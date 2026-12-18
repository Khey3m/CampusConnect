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
fun CampusMap(buildings:List<Place>,selected:Place?,pick:(Place)->Unit) {
    val context=LocalContext.current
    var gps by remember { mutableStateOf("Location optional • No live campus tiles") }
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
                }
            } catch(e:Exception) { gps="Location unavailable" }
        }
    }
    val latest by rememberUpdatedState(buildings)
    DisposableEffect(view) {
        val click=org.maplibre.android.maps.MapLibreMap.OnMapClickListener { tap ->
            val closest=latest.minByOrNull { it.point().distanceTo(tap) }
            if(closest!=null && closest.point().distanceTo(tap)<75) { pick(closest);true } else false
        }
        view.getMapAsync { it.addOnMapClickListener(click) }
        onDispose { }
    }
    LaunchedEffect(buildings,selected,position) {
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
    AndroidView(factory={view},modifier=Modifier.fillMaxWidth().height(240.dp))
    Text("MapLibre • Synthetic points. Tap a dot to select a building.")
    Text(gps)
    Row {
        TextButton({listener.launch(arrayOf(ACCESS_COARSE_LOCATION,ACCESS_FINE_LOCATION))}) { Text("Locate once") }
        position?.let { point ->
            TextButton({view.getMapAsync { it.moveCamera(CameraUpdateFactory.newLatLngZoom(point,15.0)) }}) { Text("Show device") }
            TextButton({position=null;gps="Position cleared"}) { Text("Clear") }
        }
    }
}
