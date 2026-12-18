package app.campusconnect.demo

import android.content.Context
import androidx.core.content.edit
import androidx.room.*
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray

@Entity
data class Place(@PrimaryKey val id:String,val kind:String,val name:String,val code:String,
    val parent:String,val lat:Double,val lng:Double,val source:String,val date:String)

@Dao
interface PublicCache {
    @Query("SELECT * FROM Place ORDER BY name") suspend fun all():List<Place>
    @Query("DELETE FROM Place") suspend fun clear()
    @Insert suspend fun save(data:List<Place>)
    @Transaction suspend fun replace(data:List<Place>) { clear();save(data) }
}

@Database(entities=[Place::class],version=1,exportSchema=false)
abstract class CampusDatabase:RoomDatabase() { abstract fun places():PublicCache }

fun List<Place>.search(query:String,filter:String):List<Place> {
    val words=query.lowercase().trim().split(Regex("\\s+"))
    return filter { p ->
        val tokens=(p.name+" "+p.code).lowercase().split(" ")
        (filter=="All" || p.kind==filter) && words.all { w->tokens.any { it.startsWith(w) } }
    }.sortedBy { it.name }
}

@Singleton
class Directory @Inject constructor(@param:ApplicationContext private val context:Context,private val api:DemoApi) {
    private val cache by lazy { Room.databaseBuilder(context,CampusDatabase::class.java,"public.db").build().places() }
    private fun parse(array:JSONArray)=List(array.length()) { i ->
        val p=array.getJSONObject(i)
        Place(p.getString("id"),p.getString("kind"),p.getString("name"),p.getString("code"),
            p.getString("parent"),p.getDouble("lat"),p.getDouble("lng"),p.getString("source"),p.getString("date"))
    }
    suspend fun offline()=withContext(Dispatchers.IO) {
        if(context.getSharedPreferences("cache",0).getBoolean("synced",false)) cache.all()
        else parse(JSONArray(context.assets.open("places.json").bufferedReader().use { it.readText() }))
    }
    suspend fun refresh():List<Place> {
        val data=parse(api.call("places","").getJSONArray("places"))
        cache.replace(data)
        context.getSharedPreferences("cache",0).edit { putBoolean("synced",true) }
        return data
    }
}
