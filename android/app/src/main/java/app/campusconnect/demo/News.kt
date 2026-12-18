package app.campusconnect.demo

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

@Composable
fun News(api:DemoApi,session:Session){
    val scope=rememberCoroutineScope()
    var page by remember { mutableStateOf("Public") }
    var items by remember { mutableStateOf(emptyList<JSONObject>()) }
    var groups by remember { mutableStateOf(emptyList<JSONObject>()) }
    var notice by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val tabs=listOfNotNull("Public",if(session.user!=null) "Inbox" else null,
        if(session.user?.optString("verificationStatus")=="VERIFIED" && session.user?.optString("role")=="STUDENT") "Clubs" else null)
    var name by remember { mutableStateOf("") }
    var reason by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var content by remember { mutableStateOf("") }
    var org by remember { mutableStateOf("") }
    fun refresh(action:String="",body:JSONObject=JSONObject()){
        if(busy)return
        busy=true
        notice=""
        scope.launch {
            try {
                if(action.isNotBlank()){
                    api.call(action,session.token,body)
                    notice="Saved."
                    if(action=="announcements/save"){title="";content=""}
                    if(action=="organizations/apply"){name="";reason=""}
                }
                val path=when(page){"Public"->"news";"Inbox"->"notifications/list";else->"announcements/mine"}
                val result=api.call(path,if(page=="Public") "" else session.token)
                items=result.rows()
                if(result.has("groups")) groups=result.rows("groups")
            } catch(e:CancellationException){throw e}
            catch(e:Exception){items=emptyList();groups=emptyList();notice="Check your connection and account access."}
            finally{busy=false}
        }
    }
    LaunchedEffect(page){refresh()}
    Chips(tabs,page){if(!busy && page!=it){items=emptyList();page=it}}
    OutlinedButton({refresh()},enabled=!busy){Text("Refresh")}
    if(busy) LinearProgressIndicator(Modifier.fillMaxWidth())
    if(notice.isNotBlank()) Text(notice)
    if(page=="Clubs"){
        Text("Apply to represent a demo organization")
        OutlinedTextField(name,{name=it.take(80)},label={Text("Organization name")})
        OutlinedTextField(reason,{reason=it.take(200)},label={Text("Reason")})
        Button({refresh("organizations/apply",JSONObject().put("name",name).put("reason",reason))},
            enabled=!busy && name.isNotBlank() && reason.isNotBlank()){Text("Apply")}
        if(groups.isNotEmpty()){
            Text("Officer drafts")
            groups.forEach { group ->
                FilterChip(org==group.getString("id"),{org=group.getString("id")},{Text(group.getString("name"))})
            }
            OutlinedTextField(title,{title=it.take(100)},label={Text("Headline")})
            OutlinedTextField(content,{content=it.take(1200)},label={Text("Public announcement")})
            Button({refresh("announcements/save",JSONObject().put("organizationId",org).put("title",title).put("content",content))},
                enabled=!busy && title.isNotBlank() && content.isNotBlank() && groups.any { it.getString("id")==org }) {Text("Save draft")}
        }
    }
    if(items.isEmpty() && !busy) Text("No entries to show.")
    items.forEach { item ->
        ElevatedCard(Modifier.fillMaxWidth()){
            Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                if(item.has("publisher")) Text(item.getString("publisher"),color=MaterialTheme.colorScheme.primary)
                Text(item.getString("title"),style=MaterialTheme.typography.titleLarge)
                if(item.has("content")) Text(item.getString("content"))
                if(page=="Inbox" && !item.optBoolean("read")){
                    TextButton({refresh("notifications/read",JSONObject().put("id",item.getString("id")))},enabled=!busy){Text("Mark read")}
                }
                if(page=="Clubs"){
                    val status=item.getString("status")
                    Text(status)
                    if(status!="ARCHIVED"){
                        val action=if(status=="DRAFT") "publish" else "archive"
                        TextButton({refresh("announcements/"+action,JSONObject().put("id",item.getString("id")))},enabled=!busy){Text(action.uppercase())}
                    }
                }
            }
        }
    }
}
