package me.cuberoot.app;

final class PushVendor {
    static void initialize(android.content.Context context) {
        if (com.huawei.agconnect.AGConnectInstance.getInstance() == null) {
            com.huawei.agconnect.AGConnectInstance.initialize(context);
        }
    }
}
