package app.campusconnect.demo

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

private val Context.settings by preferencesDataStore("settings")
private val themeKey = stringPreferencesKey("theme")
val green = Color(0xff006b3c)
val gold = Color(0xfff2c94c)
val pages = listOf("Home","Map","Lost & Found","Announcements","Profile")

@dagger.hilt.android.AndroidEntryPoint
class MainActivity : ComponentActivity() {
    @javax.inject.Inject lateinit var api: DemoApi
    @javax.inject.Inject lateinit var directory:Directory
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val scope = rememberCoroutineScope()
            val theme by remember { settings.data.map { it[themeKey] ?: "System" } }.collectAsState("System")
            val dark = useDark(theme, isSystemInDarkTheme())
            MaterialTheme(colorScheme = if (dark) darkColorScheme(primary=Color(0xffa6d7b5),
                background=Color(0xff121714), surface=Color(0xff202922))
                else lightColorScheme(primary=green, background=Color(0xfff7f9f8), surface=Color.White,
                    secondaryContainer=Color(0xffdfeee3), onBackground=Color(0xff18271d))) {
                Campus(api,directory,theme) { scope.launch { settings.edit { p -> p[themeKey] = it } } }
            }
        }
    }
}

@Composable
fun Campus(api:DemoApi,directory:Directory,theme:String, changeTheme:(String)->Unit) {
    val session=remember { Session() }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val holder=rememberSaveableStateHolder()
    BackHandler(tab != 0) { tab = 0 }
    Scaffold(bottomBar = {
        NavigationBar {
            listOf("Home","Map","Lost","News","Profile").forEachIndexed { i, label ->
                NavigationBarItem(selected=tab==i, onClick={tab=i},
                    icon={Text(listOf("⌂","◎","◇","≡","◯")[i],style=MaterialTheme.typography.titleLarge)},
                    label={Text(label,maxLines=1)})
            }
        }
    }) { insets ->
        holder.SaveableStateProvider(tab) {
        Column(Modifier.fillMaxSize().padding(insets).verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement=Arrangement.spacedBy(16.dp)) {
            Text(if(BuildConfig.ONLINE_DEMO) "CampusConnect    /    ONLINE DEMO" else "CampusConnect    /    DEMO",color=MaterialTheme.colorScheme.primary,fontWeight=FontWeight.Bold)
            Text(if(tab==0) "Welcome, " + (session.user?.optString("displayName") ?: "guest") else pages[tab],style=MaterialTheme.typography.headlineMedium,fontWeight=FontWeight.Bold)
            when(tab) {
                0 -> {
                    Column(Modifier.fillMaxWidth().background(Color(0xff00472a),RoundedCornerShape(22.dp)).padding(22.dp),
                        verticalArrangement=Arrangement.spacedBy(12.dp)) {
                        Text("CAMPUS DIRECTORY",color=gold,style=MaterialTheme.typography.labelLarge)
                        Text("Find your way around",style=MaterialTheme.typography.headlineSmall,color=Color.White)
                        Text("Explore sample buildings, offices and rooms without GPS.",color=Color.White)
                        Button({tab=1}, colors=ButtonDefaults.buttonColors(containerColor=gold,contentColor=Color.Black)) { Text("Find a place  →") }
                    }
                    Text("On campus",style=MaterialTheme.typography.titleLarge)
                    listOf(3 to "Read announcements",2 to "Visit Lost & Found").forEach { (index,title) ->
                        OutlinedButton({tab=index},Modifier.fillMaxWidth().heightIn(min=52.dp)) { Text(title) }
                    }
                    Text("Independent student project • Fictional demo data",style=MaterialTheme.typography.bodySmall)
                }
                1 -> Places(directory)
                2 -> {
                    if(session.user?.optString("verificationStatus")=="VERIFIED" && session.user?.optString("role")=="STUDENT") Community(api,session) else Text("Sign in and verify your student account to view community posts.")
                    Button({tab=4}) { Text("Go to profile") }
                }
                3 -> News(api,session)
                4 -> {
                    Profile(api,session)
                    Text("Appearance",style=MaterialTheme.typography.titleLarge)
                    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                        listOf("System","Light","Dark").forEach { name ->
                            FilterChip(theme==name,{changeTheme(name)},{Text(name)})
                        }
                    }
                }
            }
        }
        }
    }
}
