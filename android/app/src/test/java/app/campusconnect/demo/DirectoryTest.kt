package app.campusconnect.demo
import org.junit.Test
import org.junit.Assert.*
class DirectoryTest {
    val rows=listOf(Place("b","Building","Orchid Hall","OH","",0.0,0.0,"Demo","2026"),
        Place("r","Room","Room 101","101","b",0.0,0.0,"Demo","2026"))
    @Test fun combinedPrefixes() {
        assertEquals("b",rows.search(" ha   OR ","All").single().id)
        assertEquals("b",rows.search("oh","Building").single().id)
        assertEquals("r",rows.search("10","Room").single().id)
        assertTrue(rows.search("101","Office").isEmpty())
        assertEquals(2,rows.search("","All").size)
    }
}
