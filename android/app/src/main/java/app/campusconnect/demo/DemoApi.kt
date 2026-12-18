package app.campusconnect.demo

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import javax.inject.Inject

class DemoApi @Inject constructor() {
    suspend fun auth(action:String,email:String,password:String=""):JSONObject {
        require(email.endsWith("@example.invalid"))
        val body=JSONObject().put("email",email)
        if(BuildConfig.ONLINE_DEMO){
            require(action=="signInWithPassword")
            return call("login","",body.put("password",password))
        }
        when(action) {
            "sendOobCode" -> body.put("requestType","PASSWORD_RESET")
            else -> body.put("password",password).put("returnSecureToken",true)
        }
        return post("9099/identitytoolkit.googleapis.com/v1/accounts:$action?key=demo","",body)
    }

    suspend fun call(path:String,token:String,body:JSONObject=JSONObject()) =
        if(BuildConfig.ONLINE_DEMO) post("gateway",token,JSONObject().put("action",path).put("body",body))
        else post("8787/api/v1/$path",token,body)

    private suspend fun post(path:String,token:String,body:JSONObject)=withContext(Dispatchers.IO){
        val connection=URL(if(BuildConfig.ONLINE_DEMO) "https://campusconnect-cmu-demo.vercel.app/api/gateway" else "http://127.0.0.1:$path").openConnection() as HttpURLConnection
        try {
            connection.apply {
                requestMethod="POST"
                instanceFollowRedirects=false
                connectTimeout=5000
                readTimeout=8000
                doOutput=true
                setRequestProperty("Content-Type","application/json")
                if(token.isNotEmpty()) setRequestProperty("Authorization","Bearer $token")
            }
            connection.outputStream.use { it.write(body.toString().toByteArray()) }
            check(connection.responseCode in 200..299)
            JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        } finally { connection.disconnect() }
    }
}
