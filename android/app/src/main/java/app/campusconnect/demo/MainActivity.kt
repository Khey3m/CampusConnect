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
import androidx.compose.ui.unit.sp
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

private val Context.settings by preferencesDataStore("settings")
private val themeKey = stringPreferencesKey("theme")
val green = Color(0xff007564)
val gold = Color(0xfff2c94c)
val pages = listOf("Home","Campus map","Lost & Found","Announcements","Profile")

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
            MaterialTheme(colorScheme = if (dark) darkColorScheme(primary=Color(0xff57f2d1),
                background=Color(0xff09162a), surface=Color(0xff12253c))
                else lightColorScheme(primary=green, background=Color(0xfff3f7fb), surface=Color.White,
                    secondaryContainer=Color(0xffd3f9ee), onBackground=Color(0xff132940))) {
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
        NavigationBar(containerColor=MaterialTheme.colorScheme.surface) {
            listOf("Home","Map","Lost","News","Profile").forEachIndexed { i, label ->
                NavigationBarItem(selected=tab==i, onClick={tab=i},
                    icon={Icon(navIcons[i],null)},
                    label={Text(label,maxLines=1)})
            }
        }
    }) { insets ->
        holder.SaveableStateProvider(tab) {
        val scroll=rememberScrollState()
        val scope=rememberCoroutineScope()
        Column(Modifier.fillMaxSize().padding(insets).verticalScroll(scroll).padding(20.dp),
            verticalArrangement=Arrangement.spacedBy(16.dp)) {
            Row(Modifier.fillMaxWidth(),verticalAlignment=androidx.compose.ui.Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween){
                Row(verticalAlignment=androidx.compose.ui.Alignment.CenterVertically){
                    Icon(navIcons[1],null,Modifier.background(Color(0xff57f2d1),RoundedCornerShape(12.dp)).padding(8.dp),tint=Color(0xff0a1935))
                    Spacer(Modifier.width(9.dp))
                    Text("CampusConnect",fontSize=19.sp,fontWeight=FontWeight.Bold,letterSpacing=(-0.6).sp)
                }
                IconButton({tab=4}){Icon(navIcons[4],"Profile")}
            }
            if(tab!=0) Text(pages[tab],style=MaterialTheme.typography.headlineMedium,fontWeight=FontWeight.Bold)
            when(tab){
                0 -> HomeScreen(api,session){tab=it}
                1 -> Musuan(directory){scope.launch { scroll.animateScrollTo(0) }}
                2 -> if(session.user?.optString("verificationStatus")=="VERIFIED" && session.user?.optString("role")=="STUDENT") Community(api,session) else {
                    Text("Sign in and verify your student account to view community posts.")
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
