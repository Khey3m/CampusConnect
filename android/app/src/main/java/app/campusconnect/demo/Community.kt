package app.campusconnect.demo

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

fun JSONObject.rows(key:String="items"):List<JSONObject> {
    val a=getJSONArray(key)
    return List(a.length()) { a.getJSONObject(it) }
}

@Composable
fun Chips(labels:List<String>,value:String,select:(String)->Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)){
        labels.forEach { name -> FilterChip(name==value,{select(name)},{Text(name)}) }
    }
}

@Composable
fun Community(api:DemoApi,session:Session) {
    val scope=rememberCoroutineScope()
    var mode by remember { mutableStateOf("Feed") }
    var items by remember { mutableStateOf(emptyList<JSONObject>()) }
    var cursor by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var notice by remember { mutableStateOf("") }
    var type by remember { mutableStateOf("All") }
    var category by remember { mutableStateOf("Any") }
    var date by remember { mutableStateOf("") }
    var draft by remember { mutableStateOf<JSONObject?>(null) }
    val categories=listOf("Keys","Cards","Electronics","Clothing","Other")
    fun run(block:suspend ()->Unit){
        if(busy) return
        busy=true
        notice=""
        scope.launch {
            try { block() }
            catch(e:CancellationException){throw e}
            catch(e:Exception){notice="Unable to complete. Refresh and check your verification or connection."}
            finally { busy=false }
        }
    }
    suspend fun load(more:Boolean=false) {
        val body=JSONObject()
        if(type!="All") body.put("type",type.uppercase())
        if(category!="Any") body.put("category",category)
        if(date.isNotBlank()) body.put("incidentDate",date.trim())
        if(more) body.put("cursor",cursor)
        val result=api.call(if(mode=="Feed") "posts/feed" else "posts/mine",session.token,body)
        items=(if(more) items else emptyList())+result.rows()
        cursor=result.optString("cursor")
    }
    fun reset(){items=emptyList();cursor="";notice=""}
    LaunchedEffect(mode) { if(mode=="Feed" || mode=="My posts") run { load() } }
    Chips(listOf("Feed","My posts","Report","Inbox"),mode) { if(!busy && it!=mode){reset();draft=null;mode=it} }
    if(busy) LinearProgressIndicator(Modifier.fillMaxWidth())
    if(notice.isNotBlank()) Text(notice)
    if(mode=="Inbox"){Claims(api,session);return}
    if(mode=="Report"){
        val old=draft
        var kind by remember(old) { mutableStateOf(old?.optString("type")?:"LOST") }
        var group by remember(old) { mutableStateOf(old?.optString("category")?:"Keys") }
        var preview by remember(old) { mutableStateOf(false) }
        val fields=remember(old) { mutableStateMapOf(
            "title" to (old?.optString("title")?:""),
            "incidentDate" to (old?.optString("incidentDate")?:LocalDate.now(ZoneId.of("Asia/Manila")).toString()),
            "locationLabel" to (old?.optString("locationLabel")?:""),
            "description" to (old?.optString("description")?:"")) }
        if(!preview){
            Text("Use fictional details only. Keep identifying marks out of the public description.")
            Chips(listOf("LOST","FOUND"),kind){kind=it}
            Chips(categories,group){group=it}
            mapOf("title" to "Item","incidentDate" to "Date (YYYY-MM-DD)","locationLabel" to "Location",
                "description" to "Public description").forEach { (key,label) ->
                OutlinedTextField(fields[key].orEmpty(),{fields[key]=it},Modifier.fillMaxWidth(),label={Text(label)})
            }
            Button({preview=true},enabled=fields.values.all { it.isNotBlank() }){ Text("Preview") }
        } else {
            Text("Preview • $kind / $group")
            fields.values.forEach { Text(it) }
            TextButton({preview=false},enabled=!busy){Text("Edit")}
            Button({run {
                val body=JSONObject().put("type",kind).put("category",group)
                fields.forEach { (key,value)->body.put(key,value.trim()) }
                if(old!=null) body.put("postId",old.getString("id"))
                val saved=api.call("posts/save",session.token,body)
                api.call("posts/submit",session.token,saved)
                type="All";category="Any";date="";draft=null;mode="My posts"
            }},enabled=!busy){Text("Submit for review")}
        }
    } else {
        Chips(listOf("All","Lost","Found"),type){ if(!busy){type=it;reset();run {load()}} }
        Chips(listOf("Any")+categories,category){ if(!busy){category=it;reset();run {load()}} }
        OutlinedTextField(date,{date=it;reset()},enabled=!busy,singleLine=true,label={Text("Date (optional YYYY-MM-DD)")})
        OutlinedButton({run {load()}},enabled=!busy){Text("Refresh results")}
        if(items.isEmpty() && !busy) Text("No items shown.")
        items.forEach { item ->
            ElevatedCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                    Text(item.getString("type")+" • "+item.getString("category")+" • "+item.getString("status"))
                    Text(item.getString("title"),style=MaterialTheme.typography.titleLarge)
                    Text(item.getString("locationLabel")+" • "+item.getString("incidentDate"))
                    Text(item.getString("description"))
                    if(!item.optBoolean("mine") && mode=="Feed") key(item.getString("id")){
                        var evidence by remember { mutableStateOf("") }
                        OutlinedTextField(evidence,{evidence=it.take(500)},label={Text("Private proof for poster")})
                        Button({run {
                            api.call("claims/create",session.token,JSONObject().put("postId",item.getString("id"))
                                .put("ownershipEvidence",evidence))
                            mode="Inbox"
                        }},enabled=!busy && evidence.isNotBlank()){Text("Request recovery")}
                    }
                    if(item.has("reason")) Text("Decision: "+item.getString("reason"))
                    if(item.optBoolean("mine") && item.optString("status") in listOf("DRAFT","REJECTED","PUBLISHED"))
                        TextButton({draft=item;mode="Report"},enabled=!busy){Text("Edit and resubmit")}
                }
            }
        }
        if(cursor.isNotEmpty()) Button({run {load(true)}},enabled=!busy){Text("More items")}
    }
}
