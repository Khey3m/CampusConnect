package app.campusconnect.demo

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

val navIcons=listOf(Icons.Outlined.Home,Icons.Outlined.LocationOn,Icons.Outlined.Search,Icons.Outlined.Notifications,Icons.Outlined.Person)
private val navy=Color(0xff0a1935)
private val mint=Color(0xff57f2d1)
@Composable
fun HomeScreen(api:DemoApi,session:Session,go:(Int)->Unit){
    val colors=MaterialTheme.colorScheme
    var news by remember {mutableStateOf<List<JSONObject>?>(null)}
    var error by remember {mutableStateOf(false)}
    var attempt by remember {mutableIntStateOf(0)}
    LaunchedEffect(attempt){
        error=false
        try{news=api.call("news","").rows().take(2)}
        catch(e:CancellationException){throw e}
        catch(e:Exception){error=true}
    }
    Text("Welcome, "+(session.user?.optString("displayName")?:"guest"),fontSize=29.sp,fontWeight=FontWeight.Bold,letterSpacing=(-1).sp)
    Card(onClick={go(1)},shape=RoundedCornerShape(24.dp),colors=CardDefaults.cardColors(containerColor=navy,contentColor=Color.White)){
        Box(Modifier.fillMaxWidth().heightIn(min=212.dp)){
            Image(painterResource(R.drawable.campus_scene),null,Modifier.matchParentSize(),contentScale=ContentScale.Crop,alignment=Alignment.CenterStart)
            Box(Modifier.matchParentSize().background(Brush.horizontalGradient(0f to navy,0.38f to navy.copy(.87f),.9f to Color.Transparent)))
            Column(Modifier.padding(21.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                Text("CMU  /  MUSUAN",fontSize=12.sp,letterSpacing=1.sp,color=mint,fontWeight=FontWeight.Bold)
                Text("Explore\ncampus",fontWeight=FontWeight.Bold,fontSize=29.sp,lineHeight=31.sp)
                Button({go(1)},colors=ButtonDefaults.buttonColors(containerColor=mint,contentColor=navy)){
                    Icon(Icons.Outlined.Search,null,Modifier.size(18.dp));Spacer(Modifier.width(5.dp));Text("Find a place")
                }
            }
        }
    }
    Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(9.dp)){
        listOf("Map","Lost & found","News").forEachIndexed { i,name->
            Card(onClick={go(i+1)},modifier=Modifier.weight(1f),colors=CardDefaults.cardColors(containerColor=colors.surface),shape=RoundedCornerShape(17.dp)){
                Column(Modifier.fillMaxWidth().padding(vertical=16.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(9.dp)){
                    Icon(navIcons[i+1],null,Modifier.background(listOf(Color(0xffdff8f2),Color(0xffeee9ff),Color(0xffe3f0ff))[i],RoundedCornerShape(13.dp)).padding(10.dp),tint=listOf(green,Color(0xff653ab0),Color(0xff205faa))[i])
                    Text(name,fontWeight=FontWeight.SemiBold,fontSize=12.sp)
                }
            }
        }
    }
    Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween,verticalAlignment=Alignment.CenterVertically){
        Text("Campus updates",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)
        TextButton({go(3)}){Text("View all")}
    }
    when{
        error->{
            Text("News unavailable. The campus map works offline.")
            OutlinedButton({attempt++}){Text("Retry")}
        }
        news==null->LinearProgressIndicator(Modifier.fillMaxWidth())
        news.isNullOrEmpty()->Text("No announcements yet.")
        else->news.orEmpty().forEach { post->
            Card({go(3)},Modifier.fillMaxWidth(),colors=CardDefaults.cardColors(containerColor=colors.surface)){
                Column(Modifier.padding(18.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    Text(post.optString("publisher","CampusConnect"),color=colors.primary,style=MaterialTheme.typography.labelMedium)
                    Text(post.optString("title"),style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
                    Text(post.optString("content"),style=MaterialTheme.typography.bodyMedium,maxLines=3,overflow=androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                }
            }
        }
    }
    Text("Independent student demo • Community map",style=MaterialTheme.typography.bodySmall,color=colors.onSurfaceVariant)
}
