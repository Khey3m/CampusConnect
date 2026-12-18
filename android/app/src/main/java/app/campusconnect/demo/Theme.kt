package app.campusconnect.demo
fun useDark(theme:String, systemDark:Boolean) = when(theme) {
    "Dark" -> true
    "Light" -> false
    else -> systemDark
}
