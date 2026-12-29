package me.cuberoot.app;

import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@CapacitorPlugin(name = "SmartCubePicker")
public class SmartCubePickerPlugin extends Plugin {
    private static final long SCAN_DURATION_MS = 20_000L;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final List<DeviceCandidate> devices = new ArrayList<>();
    private final List<String> deviceRows = new ArrayList<>();
    private final Map<String, DeviceCandidate> devicesByAddress = new LinkedHashMap<>();

    private CubeRootSheetDialog.DevicePickerSheet sheet;
    private BluetoothLeScanner scanner;
    private ScanCallback scanCallback;
    private Runnable scanTimeout;
    private PluginCall pendingCall;
    private List<String> excludedDeviceIds = Collections.emptyList();
    private List<String> serviceIds = Collections.emptyList();
    private List<String> normalizedPrefixes = Collections.emptyList();
    private String availableDevicesLabel = "Available devices";
    private String noDeviceFoundLabel = "No device found";
    private boolean scanning;

    @PluginMethod
    public void requestDevice(PluginCall call) {
        if (getActivity() == null) {
            call.reject("Smart cube picker is unavailable");
            return;
        }
        getActivity().runOnUiThread(() -> beginScan(call));
    }

    @SuppressLint("MissingPermission")
    private void beginScan(PluginCall call) {
        if (pendingCall != null) {
            call.reject("A smart cube scan is already active");
            return;
        }

        List<String> prefixes;
        List<String> exclusions;
        List<String> services;
        try {
            services = readNormalizedStrings(call, "services");
            prefixes = readNormalizedStrings(call, "namePrefixes");
            exclusions = readNormalizedStrings(call, "excludedDeviceIds");
        } catch (JSONException error) {
            call.reject("Invalid smart cube filters", error);
            return;
        }
        if (prefixes.isEmpty()) {
            call.reject("At least one smart cube name prefix is required");
            return;
        }

        String blocked = scanBlockedReason();
        if (blocked != null) {
            call.reject(blocked.equals("BLUETOOTH_PERMISSION_DENIED")
                ? "Bluetooth permission is required" : "Location services must be on to scan for Bluetooth devices", blocked);
            return;
        }

        BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter bluetoothAdapter = manager == null ? null : manager.getAdapter();
        if (bluetoothAdapter == null) {
            call.reject("Bluetooth Low Energy is unavailable");
            return;
        }

        try {
            if (!bluetoothAdapter.isEnabled()) {
                call.reject("Bluetooth is disabled");
                return;
            }
            scanner = bluetoothAdapter.getBluetoothLeScanner();
        } catch (SecurityException error) {
            call.reject("Bluetooth permission is required", error);
            return;
        }
        if (scanner == null) {
            call.reject("Bluetooth scanner is unavailable");
            return;
        }

        pendingCall = call;
        normalizedPrefixes = prefixes;
        serviceIds = services;
        excludedDeviceIds = exclusions;
        availableDevicesLabel = call.getString("availableDevices", "Available devices");
        noDeviceFoundLabel = call.getString("noDeviceFound", "No device found");
        devices.clear();
        deviceRows.clear();
        devicesByAddress.clear();

        String scanningLabel = call.getString("scanning", "Scanning for a smart cube...");
        sheet = CubeRootSheetDialog.showDevicePickerSheet(
            getActivity(),
            scanningLabel,
            scanningLabel,
            call.getString("cancel", "Cancel"),
            this::selectDevice,
            () -> rejectCurrent("Smart cube selection cancelled", null)
        );

        scanCallback = createScanCallback();
        ScanSettings settings = new ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build();
        try {
            scanner.startScan(null, settings, scanCallback);
            scanning = true;
        } catch (RuntimeException error) {
            rejectCurrent("Could not start Bluetooth scan", error);
            return;
        }

        scanTimeout = () -> {
            if (pendingCall == null) return;
            stopScan();
            if (sheet != null) {
                sheet.setTitle(devices.isEmpty() ? noDeviceFoundLabel : availableDevicesLabel, false);
                if (devices.isEmpty()) sheet.setEmptyMessage(noDeviceFoundLabel);
            }
        };
        mainHandler.postDelayed(scanTimeout, SCAN_DURATION_MS);
    }

    private ScanCallback createScanCallback() {
        return new ScanCallback() {
            @Override
            public void onScanResult(int callbackType, ScanResult result) {
                mainHandler.post(() -> handleScanResult(this, result));
            }

            @Override
            public void onBatchScanResults(List<ScanResult> results) {
                if (results == null) return;
                for (ScanResult result : results) {
                    mainHandler.post(() -> handleScanResult(this, result));
                }
            }

            @Override
            public void onScanFailed(int errorCode) {
                mainHandler.post(() -> {
                    if (scanCallback != this) return;
                    rejectCurrent("Bluetooth scan failed (" + errorCode + ")", null);
                });
            }
        };
    }

    @SuppressLint("MissingPermission")
    private void handleScanResult(ScanCallback source, ScanResult result) {
        if (pendingCall == null || source != scanCallback || result == null) return;

        try {
            BluetoothDevice device = result.getDevice();
            if (device == null) return;
            ScanRecord record = result.getScanRecord();
            String name = record == null ? null : record.getDeviceName();
            if (name == null || name.trim().isEmpty()) name = device.getName();
            name = name == null ? "" : name.trim();
            String address = device.getAddress();
            if (address == null || address.isEmpty()) return;
            String addressKey = address.toUpperCase(Locale.US);
            if (excludedDeviceIds.contains(addressKey)) return;

            DeviceCandidate candidate = devicesByAddress.get(addressKey);
            if (candidate == null) {
                if (!matchesKnownPrefix(name) && !matchesService(record)) return;
                candidate = new DeviceCandidate(address, name, devices.size());
                devicesByAddress.put(addressKey, candidate);
                devices.add(candidate);
                deviceRows.add(candidate.label());
            } else {
                // Service and local name may arrive in separate advertisements.
                if (!candidate.learnName(name)) return;
                deviceRows.set(candidate.row, candidate.label());
            }
            if (sheet != null) {
                sheet.setTitle(availableDevicesLabel, scanning);
                sheet.setDevices(deviceRows);
            }
        } catch (SecurityException error) {
            rejectCurrent("Bluetooth permission is required", error);
        }
    }

    private boolean matchesService(ScanRecord record) {
        if (record == null || serviceIds.isEmpty()) return false;
        if (record.getServiceUuids() != null) {
            for (android.os.ParcelUuid uuid : record.getServiceUuids()) {
                if (serviceIds.contains(uuid.toString().toUpperCase(Locale.US))) return true;
            }
        }
        if (record.getServiceData() != null) {
            for (android.os.ParcelUuid uuid : record.getServiceData().keySet()) {
                if (serviceIds.contains(uuid.toString().toUpperCase(Locale.US))) return true;
            }
        }
        return false;
    }

    private boolean matchesKnownPrefix(String deviceName) {
        String normalizedName = deviceName.toUpperCase(Locale.US);
        for (String prefix : normalizedPrefixes) {
            if (normalizedName.startsWith(prefix)) return true;
        }
        return false;
    }

    private List<String> readNormalizedStrings(PluginCall call, String key) throws JSONException {
        JSArray values = call.getArray(key, new JSArray());
        List<String> normalized = new ArrayList<>();
        for (int index = 0; index < values.length(); index++) {
            String value = values.getString(index).trim();
            if (!value.isEmpty()) normalized.add(value.toUpperCase(Locale.US));
        }
        return normalized;
    }

    private void selectDevice(int index) {
        if (pendingCall == null || index < 0 || index >= devices.size()) return;
        DeviceCandidate selected = devices.get(index);
        PluginCall call = takePendingCall();
        JSObject result = new JSObject();
        result.put("deviceId", selected.address);
        result.put("name", selected.name);
        call.resolve(result);
    }

    private void rejectCurrent(String message, Exception error) {
        if (pendingCall == null) return;
        PluginCall call = takePendingCall();
        if (error == null) call.reject(message);
        else call.reject(message, error);
    }

    private PluginCall takePendingCall() {
        PluginCall call = pendingCall;
        pendingCall = null;
        stopScan();
        if (sheet != null) {
            CubeRootSheetDialog.DevicePickerSheet currentSheet = sheet;
            sheet = null;
            currentSheet.dismiss();
        }
        devices.clear();
        deviceRows.clear();
        devicesByAddress.clear();
        normalizedPrefixes = Collections.emptyList();
        serviceIds = Collections.emptyList();
        excludedDeviceIds = Collections.emptyList();
        return call;
    }

    private boolean granted(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    /** Null when a scan can start; otherwise the rejection code. Android 12 split the permissions. */
    private String scanBlockedReason() {
        if (Build.VERSION.SDK_INT >= 31) {
            return granted(Manifest.permission.BLUETOOTH_SCAN) && granted(Manifest.permission.BLUETOOTH_CONNECT)
                ? null : "BLUETOOTH_PERMISSION_DENIED";
        }
        if (Build.VERSION.SDK_INT >= 29) {
            if (!granted(Manifest.permission.ACCESS_FINE_LOCATION)) return "BLUETOOTH_PERMISSION_DENIED";
        } else if (!granted(Manifest.permission.ACCESS_FINE_LOCATION) && !granted(Manifest.permission.ACCESS_COARSE_LOCATION)) {
            return "BLUETOOTH_PERMISSION_DENIED";
        }
        // Scan results are withheld while the location switch is off on Android 8 to 11.
        LocationManager location = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        return location != null && !LocationManagerCompat.isLocationEnabled(location) ? "LOCATION_DISABLED" : null;
    }

    @Override
    protected void handleOnStop() {
        // A scan must not outlive the visible picker. Show the same state as the scan timeout.
        if (scanning) {
            if (pendingCall != null && scanTimeout != null) scanTimeout.run();
            else stopScan();
        }
        super.handleOnStop();
    }

    @SuppressLint("MissingPermission")
    private void stopScan() {
        if (scanTimeout != null) {
            mainHandler.removeCallbacks(scanTimeout);
            scanTimeout = null;
        }
        ScanCallback currentCallback = scanCallback;
        scanCallback = null;
        if (scanning && scanner != null && currentCallback != null) {
            try {
                scanner.stopScan(currentCallback);
            } catch (RuntimeException ignored) {}
        }
        scanning = false;
        scanner = null;
    }

    @Override
    protected void handleOnDestroy() {
        if (pendingCall != null) rejectCurrent("Smart cube selection closed", null);
        else stopScan();
        super.handleOnDestroy();
    }

    static final class DeviceCandidate {
        final String address;
        final int row;
        String name;

        DeviceCandidate(String address, String name, int row) {
            this.address = address;
            this.row = row;
            this.name = name.equalsIgnoreCase(address) ? "" : name;
        }

        String label() {
            return name.isEmpty() ? address : name;
        }

        boolean learnName(String advertised) {
            if (!name.isEmpty() || advertised.isEmpty() || advertised.equalsIgnoreCase(address)) return false;
            name = advertised;
            return true;
        }
    }
}
