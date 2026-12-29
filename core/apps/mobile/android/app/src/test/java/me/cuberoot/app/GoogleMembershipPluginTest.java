package me.cuberoot.app;

import static org.junit.Assert.*;
import com.getcapacitor.PluginCall;
import org.junit.Test;

public class GoogleMembershipPluginTest {
    private static final class Request extends PluginCall {
        int rejected;
        Request() { super(null, "GoogleMembership", "id", "purchase", null); }
        @Override public void reject(String message) { rejected++; }
    }

    @Test public void timeoutReleasesLaunchedPurchaseAndCannotRejectItsReplacement() {
        GoogleMembershipPlugin.PurchaseFlow flow = new GoogleMembershipPlugin.PurchaseFlow();
        Request first = new Request();
        Request second = new Request();
        assertTrue(flow.begin(first, "monthly", "a"));
        flow.launching();
        assertFalse(flow.begin(second, "yearly", "b"));
        flow.timeout(first);
        assertEquals(1, first.rejected);
        assertFalse(flow.awaitingResult());
        assertTrue(flow.begin(second, "yearly", "b"));
        assertFalse(flow.awaitingResult());
        flow.launching();
        flow.timeout(first);
        assertTrue(flow.awaitingResult());
        assertSame(second, flow.finish());
        assertFalse(flow.awaitingResult());
        flow.timeout(second);
        assertEquals(0, second.rejected);
    }
}
