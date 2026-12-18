package app.campusconnect.demo

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.util.UUID

@Composable
fun Claims(api:DemoApi,session:Session){
    val scope=rememberCoroutineScope()
    var records by remember { mutableStateOf(emptyList<JSONObject>()) }
    var selected by remember { mutableStateOf("") }
    var messages by remember { mutableStateOf(emptyList<JSONObject>()) }
    var content by remember(selected) { mutableStateOf("") }
    var nonce by remember(selected,content) { mutableStateOf(UUID.randomUUID().toString()) }
    var report by remember(selected) { mutableStateOf("") }
    var reason by remember(selected) { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var notice by remember { mutableStateOf("") }
    fun perform(path:String="",body:JSONObject=JSONObject()){
        if(busy) return
        busy=true
        notice=""
        scope.launch {
            try{
                val args=JSONObject().put("claimId",selected)
                if(path.isNotEmpty()){
                    api.call(path,session.token,body.put("claimId",selected))
                    if(path=="messages/send") content=""
                    if(path=="reports/submit"){reason="";report="";notice="Report submitted."}
                }
                records=api.call("claims/list",session.token).rows()
                if(selected.isNotEmpty()){
                    messages=api.call("messages/list",session.token,args).rows()
                    api.call("messages/read",session.token,args)
                }
            }catch(e:CancellationException){throw e}
            catch(e:Exception){notice="Unable to refresh. Check your connection and request status."}
            finally{busy=false}
        }
    }
    LaunchedEffect(Unit){perform()}
    Text("Arrange a handover in a staffed public place. Never share passwords or ID numbers.")
    OutlinedButton({perform()},enabled=!busy){Text("Refresh inbox")}
    if(busy) LinearProgressIndicator(Modifier.fillMaxWidth())
    if(notice.isNotBlank()) Text(notice)
    if(selected.isEmpty()){
        if(!busy && records.isEmpty()) Text("No recovery requests yet.")
        records.forEach { row ->
            OutlinedCard(onClick={selected=row.getString("id");messages=emptyList();perform()},
                enabled=!busy,modifier=Modifier.fillMaxWidth()){
                Column(Modifier.padding(16.dp)){
                    Text(row.getString("title"),style=MaterialTheme.typography.titleMedium)
                    Text((if(row.getBoolean("owner")) "Your listing" else "Your claim")+" • "+row.getString("status"))
                    if(row.optBoolean("unread")) Text("Unread message")
                }
            }
        }
        return
    }
    TextButton({selected="";messages=emptyList();perform()},enabled=!busy){Text("Back to requests")}
    val claim=records.find { it.getString("id")==selected } ?: return
    val owner=claim.getBoolean("owner")
    val status=claim.getString("status")
    val pending=status in listOf("PENDING","UNDER_REVIEW")
    Text(claim.getString("title")+" • "+status,style=MaterialTheme.typography.titleMedium)
    Text("Private evidence: "+claim.getString("ownershipEvidence"))
    if(pending && owner){
        Row{
            Button({perform("claims/accept")},enabled=!busy){Text("Accept")}
            TextButton({perform("claims/review",JSONObject().put("decision","REJECT"))},enabled=!busy){Text("Reject")}
        }
    }else if(pending){
        TextButton({perform("claims/cancel")},enabled=!busy){Text("Cancel request")}
    }else if(status=="ACCEPTED"){
        val confirmed=claim.has(if(owner) "ownerConfirmedAt" else "claimantConfirmedAt")
        if(confirmed) Text("Return confirmed. Waiting for the other person.")
        else Button({perform("claims/complete",JSONObject().put("confirmReturned",true))},enabled=!busy){Text("I confirm the item was returned")}
    }
    Text("Private conversation • Latest 50 messages")
    messages.forEach { m ->
        val mine=m.getBoolean("mine")
        Text((if(mine) "You: " else "Partner: ")+m.getString("content"))
        if(!mine) TextButton({report=m.getString("id");reason=""}){Text("Report this message")}
    }
    if(report.isNotEmpty()) {
        OutlinedTextField(reason,{reason=it.take(200)},label={Text("Reason for review")})
        Text("A reviewer will see the selected message.")
        Row{
            Button({perform("reports/submit",JSONObject().put("messageId",report).put("reason",reason))},
                enabled=!busy && reason.isNotBlank()){Text("Report")}
            TextButton({report=""}){Text("Cancel")}
        }
    }
    if(pending || status=="ACCEPTED"){
        OutlinedTextField(content,{content=it.take(1000)},enabled=!busy,label={Text("Message")})
        Button({perform("messages/send",JSONObject().put("content",content).put("clientMessageId",nonce))},
            enabled=!busy && content.isNotBlank()){Text("Send")}
    } else Text("Conversation closed")
}
