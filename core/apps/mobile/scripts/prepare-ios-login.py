"""Generate local Xcode overrides from public client identifiers. Never takes secrets."""
import hashlib
import os
from pathlib import Path
import plistlib
import re
import subprocess
import zipfile

mobile = Path(__file__).resolve().parents[1]
source = mobile / 'ios/App/App'
output = mobile.parents[2] / '.local-data/ios-login'
if os.environ.get('CR_LOGIN_VALIDATION') == '1':
    output = mobile.parents[2] / '.tmp/scratch/ios-login-validation'
output.mkdir(parents=True, exist_ok=True)
info = plistlib.loads((source / 'Info.plist').read_bytes())
rights = plistlib.loads((source / 'App.entitlements').read_bytes())
settings = [f'CR_LOGIN_PLIST = {output}/Info.plist', f'CR_LOGIN_ENTITLEMENTS = {output}/App.entitlements']


def sdk(name, url, digest):
    archive = output / (name + '.zip')
    if not archive.exists() or hashlib.sha256(archive.read_bytes()).hexdigest() != digest:
        subprocess.run(['curl', '-fsSL', '--retry', '2', url, '-o', archive], check=True)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != digest:
        raise ValueError('Unexpected SDK checksum for ' + name)
    with zipfile.ZipFile(archive) as package:
        package.extractall(output / name)
    return output / name


def scheme(value):
    info['CFBundleURLTypes'].append({'CFBundleTypeRole': 'Editor', 'CFBundleURLSchemes': [value]})


google = os.environ.get('GOOGLE_IOS_CLIENT_ID')
wechat = os.environ.get('WECHAT_MOBILE_IOS_ID')
douyin = os.environ.get('DOUYIN_MOBILE_IOS_ID')
if google:
    if not re.fullmatch(r'[0-9]+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com', google):
        raise ValueError('Expected an iOS Google client ID')
    previous = '.'.join(reversed(info['GIDClientID'].split('.')))
    info['CFBundleURLTypes'] = [
        entry for entry in info['CFBundleURLTypes'] if entry['CFBundleURLSchemes'] != [previous]
    ]
    info['GIDClientID'] = google
    scheme('.'.join(reversed(google.split('.'))))
if wechat or douyin:
    if wechat:
        if not re.fullmatch(r'wx[a-zA-Z0-9]+', wechat):
            raise ValueError('Invalid WeChat mobile AppID')
        info['CRWechatID'] = wechat
        scheme(wechat)
        info['LSApplicationQueriesSchemes'] += ['weixin', 'weixinULAPI', 'weixinURLParamsAPI']
        rights['com.apple.developer.associated-domains'] = ['applinks:cuberoot.me', 'webcredentials:cuberoot.me']
    if douyin:
        if not re.fullmatch(r'[a-zA-Z0-9_-]{6,128}', douyin):
            raise ValueError('Invalid Douyin mobile client key')
        info['CRDouyinID'] = douyin
        info['DouyinAppID'] = douyin
        scheme(douyin)
        info['LSApplicationQueriesSchemes'] += ['douyinopensdk', 'douyinliteopensdk', 'douyinsharesdk']
    wx = sdk('wechat', 'https://dldir1.qq.com/WechatWebDev/opensdk/cocoapods/OpenSDK2.1.0.zip',
             'f31f598d47543c4744efde6eedbefa7362a8caf065656062501354bec2b7e454') / 'OpenSDK2.1.0'
    dy = sdk('douyin', 'https://sf3-ttcdn-tos.pstatp.com/obj/ies-douyin-opencn/open/DouyinOpenSDK-4.2.6.zip',
             '5f45cae5e853bbc9d05066b9ed5fc50099046e394628fa74fbdff73e7889aef5')
    settings += [f'CR_WX_PATH = {wx}', f'CR_DY_PATH = {dy}/DouyinOpenSDK.xcframework/ios-arm64',
                 f'CR_DY_RESOURCES = {dy}/Resources', 'CR_SOCIAL_DEFINE = CR_SOCIAL=1',
                 'CR_SOCIAL_FLAGS[sdk=iphoneos*] = -ObjC "$(CR_WX_PATH)/libWechatOpenSDK.a" -lsqlite3 '
                 '-framework DouyinOpenSDK -framework CoreData -framework SystemConfiguration '
                 '-framework Photos -framework Network -framework QuartzCore']
(output / 'Info.plist').write_bytes(plistlib.dumps(info))
(output / 'App.entitlements').write_bytes(plistlib.dumps(rights))
(output / 'Login.xcconfig').write_text('\n'.join(settings) + '\n')
print(output / 'Login.xcconfig')
