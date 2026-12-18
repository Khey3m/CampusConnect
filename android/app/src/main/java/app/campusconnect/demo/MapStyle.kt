package app.campusconnect.demo

import android.graphics.*
import org.maplibre.android.maps.Style
import org.json.JSONArray
import org.json.JSONObject

fun musuanStyle(raw:String,buildings:List<Place>,selected:Place?):Style.Builder {
    val layers=JSONArray()
    layers.put(JSONObject("""{"id":"ground","type":"background","paint":{"background-color":"#e6f2ee"}}"""))
    fun layer(kind:String,color:String,width:Double=0.0){
        val type=if(width==0.0)"fill" else "line"
        val paint=JSONObject().put("$type-color",color)
        if(width>0)paint.put("line-width",width)
        if(kind=="building")paint.put("fill-outline-color","#6598a4")
        layers.put(JSONObject().put("id",kind).put("source","campus").put("type",type).put("paint",paint)
            .put("filter",JSONArray().put("==").put("kind").put(kind)))
    }
    layer("park","#b8e4cf");layer("water","#9bcee6");layer("road","#ffffff",5.0)
    layer("trail","#aec8bd",1.2);layer("building","#b0d1d8")
    val points=JSONArray()
    buildings.sortedBy { if(it==selected) 0 else if(it.code.isNotEmpty()) 1 else 2 }.forEach { p->
        points.put(JSONObject().put("type","Feature").put("properties",JSONObject().put("key",p.id))
            .put("geometry",JSONObject().put("type","Point").put("coordinates",JSONArray().put(p.lng).put(p.lat))))
    }
    layers.put(JSONObject("""{"id":"dots","source":"points","type":"circle","paint":{"circle-color":"#00786c","circle-radius":5,"circle-stroke-width":1.5,"circle-stroke-color":"#ffffff"}}"""))
    layers.put(JSONObject("""{"id":"names","source":"points","type":"symbol","layout":{"icon-image":"{key}","icon-anchor":"bottom","icon-offset":[0,-6],"icon-size":0.55}}"""))
    val src=JSONObject().put("campus",JSONObject().put("type","geojson").put("data",JSONObject(raw)))
        .put("points",JSONObject().put("type","geojson").put("data",JSONObject().put("type","FeatureCollection").put("features",points)))
    val builder=Style.Builder().fromJson(JSONObject().put("version",8).put("sources",src).put("layers",layers).toString())
    buildings.forEach { p->
        val label=p.code.ifBlank{p.name.removePrefix("College of ").removePrefix("University ")}
        val paint=Paint(Paint.ANTI_ALIAS_FLAG).apply { textSize=21f;typeface=Typeface.DEFAULT_BOLD }
        val bitmap=Bitmap.createBitmap(paint.measureText(label).toInt()+28,42,Bitmap.Config.ARGB_8888)
        val canvas=Canvas(bitmap)
        paint.color=if(p==selected)Color.rgb(0,109,99) else Color.WHITE
        canvas.drawRoundRect(0f,0f,bitmap.width.toFloat(),42f,12f,12f,paint)
        paint.color=if(p==selected)Color.WHITE else Color.rgb(10,32,58)
        canvas.drawText(label,14f,29f,paint)
        builder.withImage(p.id,bitmap)
    }
    return builder
}
