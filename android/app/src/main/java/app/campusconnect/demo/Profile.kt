package app.campusconnect.demo

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

class Session {
    var token by mutableStateOf("")
    var user by mutableStateOf<JSONObject?>(null)
    fun clear() { token=""; user=null }
}

@Composable
fun Profile(api:DemoApi,session:Session) {
    val scope=rememberCoroutineScope()
    var email by remember { mutableStateOf("u1@example.invalid") }
    var password by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var confirm by remember { mutableStateOf(false) }
    val account=session.user
    var name by remember(account) { mutableStateOf(account?.optString("displayName") ?: "") }
    fun runAction(block:suspend ()->Unit) {
        if(busy) return
        busy=true
        message=""
        scope.launch {
            try { block() }
            catch(e:CancellationException) { throw e }
            catch(e:Exception) { message="Request unavailable. Check your connection and demo credentials." }
            finally { busy=false }
        }
    }
    suspend fun refresh(token:String=session.token) {
        val data=api.call("me",token)
        session.user=data
        session.token=token
    }
    if(account==null) {
        Text(if(BuildConfig.ONLINE_DEMO) "Use your assigned demo login. Only fictional data is allowed." else "Use a fictional @example.invalid address and a disposable password.")
        OutlinedTextField(email,{email=it},enabled=!busy,label={Text("Demo email")},singleLine=true)
        OutlinedTextField(password,{password=it},enabled=!busy,label={Text("Demo password")},
            visualTransformation=PasswordVisualTransformation(),singleLine=true)
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            listOf("Sign in" to "signInWithPassword","Register" to "signUp").take(if(BuildConfig.ONLINE_DEMO) 1 else 2).forEach { (title,action) ->
                Button({
                    runAction {
                        val token=api.auth(action,email.trim().lowercase(),password).getString("idToken")
                        password=""
                        refresh(token)
                    }
                },enabled=!busy && password.length>=6) { Text(title) }
            }
        }
        if(!BuildConfig.ONLINE_DEMO) TextButton({
            runAction {
                runCatching { api.auth("sendOobCode",email.trim().lowercase()) }
                message="If eligible, a reset link will appear in the local emulator console."
            }
        },enabled=!busy) { Text("Reset password") }
    } else {
        val status=account.getString("verificationStatus")
        Text(account.getString("email"))
        Text("Verification • $status")
        account.optString("notice").takeIf { it.isNotBlank() }?.let { Text(it) }
        if(status in listOf("UNVERIFIED","REJECTED","EXPIRED")) {
            Text("Request a simulated student ID check. No document is collected.")
            Button({runAction {
                api.call("verification/submit",session.token,JSONObject().put("method","MANUAL_ID"))
                refresh()
            }},enabled=!busy) { Text("Request review") }
        }
        OutlinedButton({runAction { refresh() }},enabled=!busy) { Text("Refresh status") }
        OutlinedTextField(name,{name=it.take(48)},label={Text("Display name")},singleLine=true)
        Button({runAction {
            api.call("profile",session.token,JSONObject().put("displayName",name))
            refresh()
        }},enabled=!busy && name.isNotBlank()) { Text("Save name") }
        TextButton({session.clear();email="";message="";confirm=false},enabled=!busy) { Text("Sign out") }
        if(!BuildConfig.ONLINE_DEMO && account.optString("role")=="STUDENT") {
            TextButton({confirm=true},enabled=!busy) { Text("Request deletion") }
            if(confirm) AlertDialog(onDismissRequest={confirm=false},title={Text("Deactivate demo account?")},
                text={Text("This blocks access immediately and queues deletion. Sign in again first if more than five minutes have passed.")},
                confirmButton={TextButton({confirm=false;runAction {
                    api.call("account/delete-request",session.token,JSONObject().put("confirm",true))
                    session.clear()
                    email=""
                    message="Deletion requested."
                }}) { Text("Confirm") }},
                dismissButton={TextButton({confirm=false}){Text("Cancel")}})
        }
    }
    if(busy) LinearProgressIndicator(Modifier.fillMaxWidth())
    if(message.isNotBlank()) Text(message)
}
