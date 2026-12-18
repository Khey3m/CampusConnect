package app.campusconnect.demo
import org.junit.Test
import org.junit.Assert.*
class ThemeTest {
    @Test fun preferences() {
        assertTrue(useDark("System",true))
        assertFalse(useDark("System",false))
        assertTrue(useDark("Dark",false))
        assertFalse(useDark("Light",true))
    }
}
