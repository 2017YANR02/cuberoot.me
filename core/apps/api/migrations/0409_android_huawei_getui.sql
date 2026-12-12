-- Replace the multi-column CHECK from 0373. HarmonyOS uses a separate provider.
ALTER TABLE notification_push_devices
    DROP CONSTRAINT notification_push_devices_check,
    ADD CONSTRAINT notification_push_devices_target_check CHECK (
        (provider = 'getui' AND environment = 'production' AND app_id IN ('me.cuberoot.app', 'me.cuberoot.app.debug', 'me.cuberoot.app.huawei'))
        OR (provider = 'apns' AND (app_id IN ('me.cuberoot.app', 'me.cuberoot.app.debug') OR (push_version = 3 AND app_id = 'me.cuberoot.desktop')))
        OR (provider = 'wns' AND environment = 'production' AND push_version = 3 AND app_id = 'me.cuberoot.desktop')
        OR (provider = 'huawei' AND environment = 'production' AND push_version = 3 AND app_id = 'me.cuberoot.app')
    );
