package me.cuberoot.app;

import static org.junit.Assert.*;
import org.junit.Test;

public class SmartCubePickerTest {
    @Test public void serviceOnlyRowLearnsItsNameOnceWithoutMoving() {
        String address = "AA:BB:CC:DD:EE:FF";
        SmartCubePickerPlugin.DeviceCandidate device = new SmartCubePickerPlugin.DeviceCandidate(address, "", 2);
        assertEquals(address, device.label());
        assertFalse(device.learnName(address));
        assertTrue(device.learnName("GAN16ui"));
        assertEquals(2, device.row);
        assertEquals("GAN16ui", device.label());
        assertFalse(device.learnName(""));
        assertFalse(device.learnName(address));
        assertFalse(device.learnName("GAN16ui"));
        assertEquals("GAN16ui", device.name);
        assertEquals(address, device.address);
    }
}
