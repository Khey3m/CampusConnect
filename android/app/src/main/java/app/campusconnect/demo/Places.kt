package app.campusconnect.demo

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

@Composable
fun Places(directory:Directory) {
    val scope=rememberCoroutineScope()
    var rows by remember { mutableStateOf(emptyList<Place>()) }
    var query by rememberSaveable { mutableStateOf("") }
    var kind by rememberSaveable { mutableStateOf("All") }
    var selected by rememberSaveable { mutableStateOf("") }
    var count by rememberSaveable(query,kind) { mutableIntStateOf(6) }
    var status by remember { mutableStateOf("Loading…") }
    var busy by remember { mutableStateOf(false) }
    var mapVisible by rememberSaveable { mutableStateOf(false) }
    suspend fun refresh() {
        busy=true
        try { rows=directory.refresh();status="Updated from demo server" }
        catch(e:Exception) { status="Offline snapshot • Publication may have changed" }
        finally { busy=false }
    }
    LaunchedEffect(Unit) { rows=directory.offline();refresh() }
    Text("Fictional campus • These locations are for testing only.")
    OutlinedTextField(query,{query=it;selected=""},Modifier.fillMaxWidth(),singleLine=true,
        label={Text("Find a building, room or office")})
    Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(8.dp)) {
        listOf("All","Building","Room","Office").forEach { item ->
            FilterChip(kind==item,{kind=item;selected=""},{Text(item)})
        }
    }
    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        Button({mapVisible=!mapVisible}) { Text(if(mapVisible) "Hide map" else "Show map") }
        OutlinedButton({scope.launch { refresh() }},enabled=!busy) { Text("Refresh") }
    }
    Text(status,style=MaterialTheme.typography.bodySmall)
    val chosen=rows.find { it.id==selected }
    val parent=rows.find { it.id==chosen?.parent }
    if(mapVisible) CampusMap(rows.filter { it.kind=="Building" },parent ?: chosen,{ selected=it.id })
    chosen?.let { p ->
        ElevatedCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)) {
                Text(p.name,style=MaterialTheme.typography.titleLarge)
                Text(p.kind+" • "+p.code)
                parent?.let { TextButton({selected=it.id}) { Text("Inside "+it.name) } }
                rows.filter { it.parent==p.id }.forEach { child ->
                    TextButton({selected=child.id}) { Text(child.name) }
                }
                Text(p.source+" • "+p.date,style=MaterialTheme.typography.bodySmall)
                TextButton({selected=""}) { Text("Close details") }
            }
        }
    }
    val results=rows.search(query,kind)
    Text("${results.size} places",style=MaterialTheme.typography.titleMedium)
    results.take(count).forEach { p ->
        OutlinedCard(onClick={selected=p.id},modifier=Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                Text(p.name,style=MaterialTheme.typography.titleMedium)
                Text(p.kind+" • "+p.code)
            }
        }
    }
    if(count<results.size) TextButton({count+=6}) { Text("More places") }
}
