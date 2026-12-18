package app.campusconnect.demo

import android.Manifest.permission.*
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.location.LocationManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.location.LocationManagerCompat
import android.os.CancellationSignal
import androidx.core.content.ContextCompat
import org.maplibre.android.MapLibre
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.MapView
import org.maplibre.android.maps.Style

private fun Place.point()=LatLng(lat,lng)

@Composable
fun CampusMap(buildings:List<Place>,selected:Place?,pick:(Place)->Unit,raw:String?=null) {
    val context=LocalContext.current
    var gps by remember { mutableStateOf(if(raw==null) "Location optional • No live campus tiles" else "Tap a labeled building to see details.") }
    var position by remember { mutableStateOf<LatLng?>(null) }
    var signal by remember { mutableStateOf<CancellationSignal?>(null) }
    val view=remember { MapLibre.getInstance(context);MapView(context).apply { onCreate(null) } }
    DisposableEffect(view) {
        view.onStart();view.onResume()
        onDispose { signal?.cancel(); view.onPause();view.onStop();view.onDestroy() }
    }
    val listener=rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if(context.checkSelfPermission(ACCESS_COARSE_LOCATION)!=PERMISSION_GRANTED) {
            gps="Location denied. The list and map still work."
        } else {
            val manager=context.getSystemService(LocationManager::class.java)
            val provider=if(context.checkSelfPermission(ACCESS_FINE_LOCATION)==PERMISSION_GRANTED &&
                manager.isProviderEnabled(LocationManager.GPS_PROVIDER)) LocationManager.GPS_PROVIDER else LocationManager.NETWORK_PROVIDER
            gps="Finding position…"
            signal?.cancel()
            signal=CancellationSignal()
            try {
                LocationManagerCompat.getCurrentLocation(manager,provider,signal,ContextCompat.getMainExecutor(context)) { loc ->
                    gps=if(loc==null) "No position available" else "Device position • ±${loc.accuracy.toInt()} m"
                    position=loc?.let { LatLng(it.latitude,it.longitude) }
                    if(raw!=null && loc!=null && (loc.latitude !in 7.852..7.868 || loc.longitude !in 125.04..125.057)){
                        position=null
                        gps="Your position is outside the campus map."
                    }
                }
            } catch(e:Exception) { gps="Location unavailable" }
        }
    }
    val latest by rememberUpdatedState(buildings)
    DisposableEffect(view) {
        view.getMapAsync { map ->
            map.addOnMapClickListener { tap ->
                val hit=if(raw==null) null else {
                    val screen=map.projection.toScreenLocation(tap)
                    val feature=map.queryRenderedFeatures(screen,"names","dots","building").firstOrNull()
                    val id=feature?.getStringProperty("key") ?: feature?.getStringProperty("id")
                    latest.find { it.id==id }
                }
                val threshold=if(raw==null)75.0 else (map.projection.getMetersPerPixelAtLatitude(tap.latitude)*20*context.resources.displayMetrics.density).coerceAtMost(30.0)
                val match=hit ?: latest.minByOrNull { it.point().distanceTo(tap) }?.takeIf { it.point().distanceTo(tap)<threshold }
                if(match!=null) { pick(match);true } else false
            }
        }
        onDispose { }
    }
    if(raw!=null){
        LaunchedEffect(buildings,selected,position){
            val pins=if(position==null)buildings else buildings+Place("device","GPS","You","You","",position!!.latitude,position!!.longitude,"","")
            val style=musuanStyle(raw,pins,selected)
            view.getMapAsync { map->
                map.setStyle(style)
                map.moveCamera(CameraUpdateFactory.newLatLngZoom(selected?.point()?:LatLng(7.86055,125.0505),if(selected==null)16.5 else 18.5))
            }
        }
    } else LaunchedEffect(buildings,selected,position) {
        val dots=buildings.map { it.point() } + listOfNotNull(position)
        val layers=dots.mapIndexed { i,p ->
            val color=when { i>=buildings.size -> "#185aca";p==selected?.point() -> "#a95c00";else -> "#006b3c" }
            """{"id":"pin$i","type":"circle","source":"src$i","paint":{"circle-radius":11,"circle-color":"$color","circle-stroke-width":3,"circle-stroke-color":"#ffffff"}}"""
        }
        val sources=dots.mapIndexed { i,p ->
            """"src$i":{"type":"geojson","data":{"type":"Point","coordinates":[${p.longitude},${p.latitude}]}}"""
        }
        val background="""{"id":"ground","type":"background","paint":{"background-color":"#dfeee3"}}"""
        val style="""{"version":8,"sources":{${sources.joinToString()}},"layers":[${(listOf(background)+layers).joinToString()}]}"""
        view.getMapAsync { map ->
            map.setStyle(Style.Builder().fromJson(style))
            map.moveCamera(CameraUpdateFactory.newLatLngZoom(selected?.point() ?: LatLng(0.0,0.0),15.0))
        }
    }
    AndroidView(factory={view},modifier=Modifier.fillMaxWidth().height(if(raw==null)240.dp else 315.dp))
    if(raw==null) Text("MapLibre • Synthetic points. Tap a dot to select a building.") else {
        val links=androidx.compose.ui.platform.LocalUriHandler.current
        TextButton({links.openUri("https://www.openstreetmap.org/copyright")}) {
            Text("© OpenStreetMap contributors · ODbL 1.0",style=MaterialTheme.typography.bodySmall)
        }
    }
    Text(gps)
    Row {
        TextButton({listener.launch(arrayOf(ACCESS_COARSE_LOCATION,ACCESS_FINE_LOCATION))}) { Text("Locate once") }
        position?.let { point ->
            TextButton({view.getMapAsync { it.moveCamera(CameraUpdateFactory.newLatLngZoom(point,15.0)) }}) { Text("Show device") }
            TextButton({position=null;gps="Position cleared"}) { Text("Clear") }
        }
    }
}
