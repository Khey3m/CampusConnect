package app.campusconnect.demo

import android.content.Context
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import org.json.JSONObject

class MusuanData(context:Context) {
    val raw=context.assets.open("cmu.json").bufferedReader().use { it.readText() }
    val map=JSONObject(raw)
    val buildings=map.rows("features").map { it.getJSONObject("properties") }.filter { it.has("name") }.map {
        Place(it.getString("id"),"Building",it.getString("name"),it.getString("code"),"",
            it.getDouble("lat"),it.getDouble("lng"),"OpenStreetMap",it.getString("edited"))
    }.sortedBy { it.name }
}

@Composable
fun Musuan(directory:Directory,backToTop:()->Unit) {
    var mode by rememberSaveable { mutableStateOf("CMU Musuan") }
    Chips(listOf("CMU Musuan","Demo rooms"),mode) { mode=it }
    if(mode=="Demo rooms"){ Places(directory);return }
    val context=LocalContext.current
    val links=LocalUriHandler.current
    val data=remember { MusuanData(context) }
    var query by rememberSaveable { mutableStateOf("") }
    var selection by rememberSaveable { mutableStateOf("") }
    var limit by rememberSaveable(query){mutableIntStateOf(8)}
    val selected=data.buildings.find { it.id==selection }
    val results=data.buildings.search(query,"All")
    OutlinedTextField(query,{query=it;selection=""},Modifier.fillMaxWidth(),singleLine=true,
        label={Text("Find a building or college")},placeholder={Text("Try CISC or Library")},
        trailingIcon={if(query.isNotEmpty()) TextButton({query="";selection=""}){Text("Clear")}})
    if(query.isNotBlank() && selected==null) {
        if(results.isEmpty())Text("No matching building. Try a shorter name.")
        results.take(3).forEach { p-> OutlinedButton({selection=p.id;backToTop()},Modifier.fillMaxWidth()){Text(p.name)} }
    }
    CampusMap(data.buildings,selected,{selection=it.id},data.raw)
    if(selected!=null){
        ElevatedCard(Modifier.fillMaxWidth()){
            Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                Text(selected.name,style=MaterialTheme.typography.titleLarge)
                Text("Map record edited "+selected.date)
                Button({links.openUri("https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}")}){Text("Get directions")}
                Row{
                    TextButton({links.openUri("https://www.openstreetmap.org/way/"+selected.id)}){Text("View source")}
                    TextButton({selection="";query=""}){Text("Recenter")}
                }
            }
        }
    }
    Text("Community map • "+data.map.getString("retrieved")+". Names may change. Markers show buildings, not entrances.",style=MaterialTheme.typography.bodySmall)
    Text(if(results.size==1) "1 matching place" else "${results.size} matching places",style=MaterialTheme.typography.titleMedium)
    results.take(limit).forEach { p->
        OutlinedCard({selection=p.id;backToTop()},Modifier.fillMaxWidth()){
            Text(p.name,Modifier.padding(16.dp),style=MaterialTheme.typography.titleMedium)
        }
    }
    if(limit<results.size) TextButton({limit+=8}){Text("More places")}
}
