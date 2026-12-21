/* @ts-self-types="./shell-actions.d.ts" */
/**
 * # runtime/shell-actions.js — the Android action catalogue as code
 *
 * Generated from packages/shell/actions.json by tools/shell-gen.mjs so shell.js can negotiate with
 * whatever APK bridge it runs in: every action id with its capability, kind, the bridge version it needs,
 * the Android permissions it costs, and the mock the gate answers with (CI runs Chromium, never the APK).
 * Both sides of the bridge are generated from the one catalogue, so they cannot drift; a doc written into
 * this file by hand is deleted by the next regeneration.
 *
 * ![The module's map: no runtime imports, two exports, read by shell.js](https://cdn.jsdelivr.net/gh/damanoreshkan-beep/microspec@main/docs/art/module-shell-actions.svg)
 *
 * ## Import
 * ```js
 * import { ACTIONS, CATALOGUE_BRIDGE } from "/_rt/shell-actions.js";                   // an app's page
 * import { ACTIONS } from "@microspec/core/runtime/shell-actions.js";                  // a product rt/ module or a Deno test
 * ```
 *
 * ## What it exports
 * - {@link CATALOGUE_BRIDGE} — the bridge version this catalogue was generated for (what the PAGE was built against).
 * - {@link ACTIONS} — id → `{ capability, kind, minBridge, android, mock }` for all 126 actions (bridge 53).
 * - {@link FLAVOUR_OF} / {@link FLAVOURS} — the heavier shell flavours, so the download path forwards what a
 *   spec declares instead of a hand-typed name (which is how every `mesh` app once downloaded the `full` shell).
 *
 * ## How it fits
 * Imported by runtime/shell.js, which compares CATALOGUE_BRIDGE with the bridge the APK reports and refuses
 * an action whose minBridge is ahead of it; the mock is what the verify gate receives for every action.
 * Regenerate with `deno task shell` after editing the catalogue — the 8n8 node `shell` reds a stale table.
 * @module
 */
// Run `deno task shell` after changing the catalogue; `--check` gates it before every push.
/** The bridge version this catalogue was generated for — what the PAGE was built against. */
export const CATALOGUE_BRIDGE = 53;
/** The heavier shell FLAVOURS, capability -> the flavours that carry it. A capability absent here is carried
 *  by every flavour; one named here needs the APK built with one of its flavours, or the bridge refuses the
 *  action on the device with "capability not granted to this page". Derived so no caller re-types the list. */
export const FLAVOUR_OF = {
  "godot": [
    "godot"
  ],
  "mesh": [
    "mesh",
    "os"
  ],
  "flash": [
    "flash"
  ],
  "audit": [
    "os"
  ],
  "control": [
    "os"
  ]
};
/** The flavour names a spec's profile.apk may ask for, from FLAVOUR_OF — the ONE list, never a literal. */
export const FLAVOURS = [...new Set(Object.values(FLAVOUR_OF).flat())].sort();
/** Every shell action by id: { capability, kind ("call"|"subscribe"), minBridge, android permissions, mock }. */
export const ACTIONS = {
  "system.info": {
    "capability": "system",
    "kind": "call",
    "minBridge": 1,
    "android": [],
    "mock": {
      "bridge": 1,
      "sdk": 36,
      "release": "16",
      "model": "Gate Device",
      "pkg": "apk.microspec.a0000000000000000",
      "caps": "alarm,background,location,notify,system",
      "version": "1.0",
      "build": 1,
      "installed": 1893479400000,
      "perms": {
        "POST_NOTIFICATIONS": true,
        "RECEIVE_BOOT_COMPLETED": true,
        "FOREGROUND_SERVICE": true,
        "ACCESS_FINE_LOCATION": true,
        "ACCESS_BACKGROUND_LOCATION": false,
        "ACCESS_WIFI_STATE": true,
        "READ_PHONE_STATE": true,
        "BLUETOOTH": true,
        "BLUETOOTH_ADMIN": true,
        "BLUETOOTH_SCAN": false,
        "REQUEST_INSTALL_PACKAGES": true
      },
      "locationOn": true
    }
  },
  "notify.show": {
    "capability": "notify",
    "kind": "call",
    "minBridge": 1,
    "android": [
      "POST_NOTIFICATIONS"
    ],
    "mock": {
      "id": "gate-note"
    }
  },
  "notify.cancel": {
    "capability": "notify",
    "kind": "call",
    "minBridge": 1,
    "android": [
      "POST_NOTIFICATIONS"
    ],
    "mock": {
      "ok": true
    }
  },
  "alarm.set": {
    "capability": "alarm",
    "kind": "call",
    "minBridge": 1,
    "android": [
      "RECEIVE_BOOT_COMPLETED"
    ],
    "mock": {
      "id": "gate-alarm",
      "at": 1893479400000,
      "exact": true
    }
  },
  "alarm.cancel": {
    "capability": "alarm",
    "kind": "call",
    "minBridge": 1,
    "android": [
      "RECEIVE_BOOT_COMPLETED"
    ],
    "mock": {
      "ok": true
    }
  },
  "alarm.list": {
    "capability": "alarm",
    "kind": "call",
    "minBridge": 1,
    "android": [
      "RECEIVE_BOOT_COMPLETED"
    ],
    "mock": {
      "alarms": [
        {
          "id": "gate-alarm",
          "at": 1893479400000,
          "title": "Gate alarm"
        }
      ]
    }
  },
  "system.update": {
    "capability": "system",
    "kind": "call",
    "minBridge": 2,
    "android": [
      "REQUEST_INSTALL_PACKAGES"
    ],
    "mock": {
      "started": true
    }
  },
  "bg.start": {
    "capability": "background",
    "kind": "call",
    "minBridge": 3,
    "android": [
      "FOREGROUND_SERVICE",
      "POST_NOTIFICATIONS"
    ],
    "mock": {
      "running": true
    }
  },
  "bg.stop": {
    "capability": "background",
    "kind": "call",
    "minBridge": 3,
    "android": [
      "FOREGROUND_SERVICE"
    ],
    "mock": {
      "running": false
    }
  },
  "bg.status": {
    "capability": "background",
    "kind": "call",
    "minBridge": 3,
    "android": [],
    "mock": {
      "running": true,
      "since": 1893479400000,
      "fixes": 12
    }
  },
  "location.watch": {
    "capability": "location",
    "kind": "subscribe",
    "minBridge": 3,
    "android": [
      "ACCESS_FINE_LOCATION",
      "ACCESS_BACKGROUND_LOCATION"
    ],
    "mock": {
      "lat": 50.4501,
      "lon": 30.5234,
      "acc": 12.5,
      "at": 1893479400000
    }
  },
  "wifi.scan": {
    "capability": "wifi",
    "kind": "call",
    "minBridge": 4,
    "android": [
      "ACCESS_WIFI_STATE",
      "ACCESS_FINE_LOCATION"
    ],
    "mock": {
      "networks": [
        {
          "ssid": "Gate-AP",
          "bssid": "02:00:00:00:00:01",
          "rssi": -47,
          "freq": 5180,
          "caps": "[WPA2-PSK-CCMP][ESS]"
        },
        {
          "ssid": "Gate-Guest",
          "bssid": "02:00:00:00:00:02",
          "rssi": -71,
          "freq": 2437,
          "caps": "[ESS]"
        }
      ],
      "throttled": false
    }
  },
  "wifi.info": {
    "capability": "wifi",
    "kind": "call",
    "minBridge": 4,
    "android": [
      "ACCESS_WIFI_STATE",
      "ACCESS_FINE_LOCATION"
    ],
    "mock": {
      "connected": true,
      "ssid": "Gate-AP",
      "bssid": "02:00:00:00:00:01",
      "rssi": -47,
      "freq": 5180,
      "ip": "192.168.1.42"
    }
  },
  "cell.info": {
    "capability": "cell",
    "kind": "call",
    "minBridge": 4,
    "android": [
      "READ_PHONE_STATE",
      "ACCESS_FINE_LOCATION"
    ],
    "mock": {
      "cells": [
        {
          "type": "lte",
          "mcc": 255,
          "mnc": 1,
          "lac": 4102,
          "cid": 27183,
          "pci": 301,
          "arfcn": 1300,
          "rssi": -89,
          "serving": true
        },
        {
          "type": "lte",
          "mcc": 255,
          "mnc": 1,
          "pci": 118,
          "arfcn": 1300,
          "rssi": -104,
          "serving": false
        }
      ]
    }
  },
  "system.grant": {
    "capability": "system",
    "kind": "call",
    "minBridge": 5,
    "android": [],
    "mock": {
      "state": "granted"
    }
  },
  "ble.state": {
    "capability": "ble",
    "kind": "call",
    "minBridge": 6,
    "android": [
      "BLUETOOTH_CONNECT"
    ],
    "mock": {
      "supported": true,
      "on": true,
      "advertising": false,
      "extAdv": true,
      "maxAdvLen": 1650,
      "multiAdv": true
    }
  },
  "ble.scan": {
    "capability": "ble",
    "kind": "subscribe",
    "minBridge": 6,
    "android": [
      "BLUETOOTH_SCAN",
      "BLUETOOTH_CONNECT",
      "ACCESS_FINE_LOCATION"
    ],
    "mock": {
      "addr": "02:00:00:00:AA:01",
      "name": "Gate Beacon",
      "rssi": -62,
      "at": 1893479400000,
      "raw": "0201060303b2fc0716b2fc41424344",
      "tx": -8,
      "tns": 41000000000,
      "dstat": 0,
      "legacy": true,
      "conn": true
    }
  },
  "ble.advertise": {
    "capability": "advertise",
    "kind": "call",
    "minBridge": 26,
    "android": [
      "BLUETOOTH_ADVERTISE"
    ],
    "mock": {
      "advertising": true,
      "bytes": 22,
      "replaced": false
    }
  },
  "ble.silence": {
    "capability": "advertise",
    "kind": "call",
    "minBridge": 26,
    "android": [
      "BLUETOOTH_ADVERTISE"
    ],
    "mock": {
      "advertising": false
    }
  },
  "ble.advertiseRaw": {
    "capability": "advertise-raw",
    "kind": "call",
    "minBridge": 27,
    "android": [
      "BLUETOOTH_ADVERTISE"
    ],
    "mock": {
      "advertising": true,
      "bytes": 20,
      "replaced": false
    }
  },
  "usb.list": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 6,
    "android": [],
    "mock": {
      "devices": [
        {
          "vid": 7504,
          "pid": 24596,
          "name": "HackRF One",
          "cls": 255
        }
      ]
    }
  },
  "usb.open": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 30,
    "android": [],
    "mock": {
      "opened": true,
      "vid": 2821,
      "pid": 6551,
      "name": "802.11ac WLAN Adapter"
    }
  },
  "usb.close": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 53,
    "android": [],
    "mock": {
      "closed": true
    }
  },
  "usb.control": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 30,
    "android": [],
    "mock": {
      "len": 4,
      "data": "3725490c"
    }
  },
  "usb.switch": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 30,
    "android": [],
    "mock": {
      "switched": true
    }
  },
  "usb.bulk": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 30,
    "android": [],
    "mock": {
      "len": 0,
      "data": ""
    }
  },
  "usb.batch": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 31,
    "android": [],
    "mock": {
      "count": 0,
      "fail": 0,
      "reads": []
    }
  },
  "flash.run": {
    "capability": "flash",
    "kind": "call",
    "minBridge": 38,
    "android": [],
    "mock": {
      "ok": true,
      "bytes": 2705952
    }
  },
  "flash.progress": {
    "capability": "flash",
    "kind": "subscribe",
    "minBridge": 38,
    "android": [],
    "mock": {
      "pct": 62,
      "line": "Writing data with fileSize: 2705952"
    }
  },
  "rf.attach": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 32,
    "android": [],
    "mock": {
      "attached": true,
      "channel": 6
    }
  },
  "rf.frames": {
    "capability": "usb",
    "kind": "subscribe",
    "minBridge": 49,
    "android": [],
    "mock": {
      "a1": "ff:ff:ff:ff:ff:ff",
      "a2": "b0:be:76:fd:17:26",
      "a3": "b0:be:76:fd:17:26",
      "type": 0,
      "subtype": 8,
      "kind": "ap",
      "bssid": "b0:be:76:fd:17:26",
      "ssid": "Home",
      "rssi": -43,
      "ch": 6
    }
  },
  "rf.detach": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 32,
    "android": [],
    "mock": {
      "detached": true
    }
  },
  "system.logs": {
    "capability": "system",
    "kind": "call",
    "minBridge": 16,
    "android": [],
    "mock": {
      "lines": [
        "0.4s subscribe id=1 action=ble.scan",
        "0.4s ack sent id=1",
        "0.5s withPermissions ble.scan need=3",
        "0.6s permissions granted=true",
        "0.6s startStream ble.scan live=true caps=alarm,background,ble",
        "0.7s scan started"
      ]
    }
  },
  "server.start": {
    "capability": "server",
    "kind": "call",
    "minBridge": 19,
    "android": [
      "ACCESS_WIFI_STATE"
    ],
    "mock": {
      "running": true,
      "port": 8080,
      "url": "http://192.168.1.42:8080/",
      "hits": 0,
      "routes": 1
    }
  },
  "server.put": {
    "capability": "server",
    "kind": "call",
    "minBridge": 19,
    "android": [],
    "mock": {
      "path": "/",
      "bytes": 128
    }
  },
  "server.stop": {
    "capability": "server",
    "kind": "call",
    "minBridge": 19,
    "android": [],
    "mock": {
      "running": false
    }
  },
  "server.status": {
    "capability": "server",
    "kind": "call",
    "minBridge": 19,
    "android": [
      "ACCESS_WIFI_STATE"
    ],
    "mock": {
      "running": true,
      "port": 8080,
      "url": "http://192.168.1.42:8080/",
      "hits": 3,
      "routes": 1,
      "token": "0123456789abcdef0123456789abcdef"
    }
  },
  "files.grant": {
    "capability": "files",
    "kind": "call",
    "minBridge": 20,
    "android": [],
    "mock": {
      "granted": true,
      "uri": "content://gate/tree/Documents",
      "name": "Documents"
    }
  },
  "files.roots": {
    "capability": "files",
    "kind": "call",
    "minBridge": 20,
    "android": [],
    "mock": {
      "roots": [
        {
          "uri": "content://gate/tree/Documents",
          "name": "Documents"
        }
      ]
    }
  },
  "files.list": {
    "capability": "files",
    "kind": "call",
    "minBridge": 20,
    "android": [],
    "mock": {
      "uri": "content://gate/tree/Documents",
      "docId": "Documents",
      "entries": [
        {
          "docId": "Documents/notes",
          "name": "notes",
          "mime": "vnd.android.document/directory",
          "dir": true,
          "size": 0,
          "at": 1893479400000
        },
        {
          "docId": "Documents/readme.txt",
          "name": "readme.txt",
          "mime": "text/plain",
          "dir": false,
          "size": 128,
          "at": 1893479400000
        }
      ]
    }
  },
  "files.read": {
    "capability": "files",
    "kind": "call",
    "minBridge": 20,
    "android": [],
    "mock": {
      "docId": "Documents/readme.txt",
      "bytes": 11,
      "base64": "Z2F0ZSBzYW1wbGU="
    }
  },
  "files.write": {
    "capability": "files",
    "kind": "call",
    "minBridge": 20,
    "android": [],
    "mock": {
      "docId": "Documents/note.txt",
      "bytes": 11
    }
  },
  "system.settings": {
    "capability": "system",
    "kind": "call",
    "minBridge": 21,
    "android": [],
    "mock": {
      "opened": true,
      "page": "app"
    }
  },
  "system.audit": {
    "capability": "audit",
    "kind": "call",
    "minBridge": 39,
    "android": [],
    "mock": {
      "at": 1760000000000,
      "accessibility": [],
      "admins": [],
      "listeners": [],
      "keyboards": [
        "com.example.keyboard/.Ime"
      ],
      "keyboard": "com.example.keyboard/.Ime",
      "vpn": false,
      "apps": [
        {
          "pkg": "com.example.app",
          "system": false,
          "installer": "com.android.vending",
          "installed": 1750000000000,
          "updated": 1755000000000,
          "a11y": false,
          "granted": [
            "INTERNET"
          ]
        },
        {
          "pkg": "com.android.settings",
          "system": true,
          "installed": 1700000000000,
          "updated": 1700000000000,
          "a11y": false
        }
      ]
    }
  },
  "control.brightness": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [
      "WRITE_SETTINGS"
    ],
    "mock": {
      "percent": 40
    }
  },
  "control.volume": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "stream": "music",
      "percent": 60
    }
  },
  "control.torch": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "on": true
    }
  },
  "control.vibrate": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "ms": 200
    }
  },
  "control.launch": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "launched": true,
      "pkg": "com.android.settings"
    }
  },
  "control.speak": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "spoken": true
    }
  },
  "control.clip": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "bytes": 11
    }
  },
  "control.apps": {
    "capability": "control",
    "kind": "call",
    "minBridge": 41,
    "android": [],
    "mock": {
      "count": 1,
      "apps": [
        {
          "pkg": "com.example.video",
          "label": "Video",
          "launcher": true,
          "routes": [
            {
              "activity": "com.example.video.Watch",
              "schemes": [
                "https",
                "example"
              ],
              "hosts": [
                "example.com"
              ],
              "paths": [
                "/watch*"
              ]
            }
          ]
        }
      ]
    }
  },
  "control.open": {
    "capability": "control",
    "kind": "call",
    "minBridge": 41,
    "android": [],
    "mock": {
      "opened": true,
      "overlay": true
    }
  },
  "control.overlay": {
    "capability": "control",
    "kind": "call",
    "minBridge": 41,
    "android": [],
    "mock": {
      "granted": true
    }
  },
  "control.filter": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "on": true,
      "color": "#ff8800",
      "alpha": 30,
      "full": true,
      "overlay": true
    }
  },
  "control.image": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "on": true,
      "lock": false
    }
  },
  "control.scene": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "shown": true
    }
  },
  "control.run": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "running": true
    }
  },
  "control.wake": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "woke": true
    }
  },
  "control.taps": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "taps": 0,
      "recent": 0,
      "triple": false
    }
  },
  "control.zones": {
    "capability": "control",
    "kind": "call",
    "minBridge": 43,
    "android": [],
    "mock": {
      "on": true,
      "zones": 0,
      "lock": false
    }
  },
  "control.audio": {
    "capability": "control",
    "kind": "call",
    "minBridge": 44,
    "android": [],
    "mock": {
      "on": true,
      "ms": 0
    }
  },
  "control.events": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "events": [
        {
          "key": "batman",
          "ts": 0
        }
      ]
    }
  },
  "control.access": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "enabled": true
    }
  },
  "control.nav": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "done": true
    }
  },
  "control.tap": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "done": true
    }
  },
  "control.swipe": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "done": true
    }
  },
  "control.type": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "done": true
    }
  },
  "control.screen": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "count": 1,
      "nodes": [
        {
          "text": "OK",
          "cls": "android.widget.Button",
          "bounds": [
            0,
            0,
            100,
            50
          ],
          "clickable": true
        }
      ]
    }
  },
  "control.click": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "done": true
    }
  },
  "control.scroll": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "done": true
    }
  },
  "control.notifs": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "count": 1,
      "notes": [
        {
          "pkg": "com.example",
          "title": "Hi",
          "text": "A message",
          "ts": 0
        }
      ]
    }
  },
  "control.foreground": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "pkg": "com.android.settings",
      "activity": "com.android.settings.Settings"
    }
  },
  "control.record": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "recording": true
    }
  },
  "control.rotation": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "autoRotate": false,
      "orientation": "portrait"
    }
  },
  "control.ringer": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "ringer": "vibrate"
    }
  },
  "control.dnd": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "filter": "priority",
      "granted": true
    }
  },
  "control.media": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "key": "playpause"
    }
  },
  "control.lock": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "locked": true,
      "admin": true
    }
  },
  "control.contacts": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "granted": true,
      "count": 1,
      "contacts": [
        {
          "name": "Ada",
          "number": "+100000000"
        }
      ]
    }
  },
  "control.calendar": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "granted": true,
      "count": 1,
      "events": [
        {
          "title": "Standup",
          "begin": 0,
          "end": 0
        }
      ]
    }
  },
  "control.call": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "calling": true,
      "direct": false
    }
  },
  "control.screenshot": {
    "capability": "control",
    "kind": "call",
    "minBridge": 42,
    "android": [],
    "mock": {
      "granted": true,
      "png": "iVBORw0KGgo="
    }
  },
  "control.settings": {
    "capability": "control",
    "kind": "call",
    "minBridge": 40,
    "android": [],
    "mock": {
      "ringer": "normal",
      "autoRotate": true,
      "timeoutMs": 30000,
      "fontScale": 1,
      "brightness": 40,
      "adaptive": true,
      "airplane": false
    }
  },
  "system.battery": {
    "capability": "system",
    "kind": "call",
    "minBridge": 21,
    "android": [],
    "mock": {
      "level": 72,
      "charging": false,
      "saver": false,
      "unrestricted": true,
      "temp": 298
    }
  },
  "files.share": {
    "capability": "files",
    "kind": "call",
    "minBridge": 21,
    "android": [],
    "mock": {
      "shared": true,
      "uri": "content://gate/downloads/1",
      "bytes": 11
    }
  },
  "lan.scan": {
    "capability": "lan",
    "kind": "subscribe",
    "minBridge": 22,
    "android": [
      "ACCESS_WIFI_STATE",
      "CHANGE_WIFI_MULTICAST_STATE"
    ],
    "mock": {
      "ip": "192.168.1.1",
      "name": "router.lan",
      "ports": "80,443",
      "via": "tcp",
      "at": 1893479400000
    }
  },
  "lan.ports": {
    "capability": "lan",
    "kind": "subscribe",
    "minBridge": 25,
    "android": [],
    "mock": {
      "port": 8080,
      "family": "4",
      "probe": "http",
      "hex": "485454502f312e3120323030204f4b0d0a5365727665723a206d6963726f737065632d73746174696f6e2f310d0a436f6e74656e742d547970653a20746578742f68746d6c0d0a0d0a3c7469746c653e6d6963726f73706563204f533c2f7469746c653e",
      "tls": "",
      "cert": "",
      "proto": "",
      "ms": 3,
      "at": 1893479400000
    }
  },
  "media.show": {
    "capability": "media",
    "kind": "call",
    "minBridge": 28,
    "android": [
      "FOREGROUND_SERVICE",
      "POST_NOTIFICATIONS"
    ],
    "mock": {
      "ok": true
    }
  },
  "media.hide": {
    "capability": "media",
    "kind": "call",
    "minBridge": 28,
    "android": [
      "FOREGROUND_SERVICE"
    ],
    "mock": {
      "ok": true
    }
  },
  "media.command": {
    "capability": "media",
    "kind": "subscribe",
    "minBridge": 28,
    "android": [],
    "mock": {
      "ack": true
    }
  },
  "share.target": {
    "capability": "share",
    "kind": "call",
    "minBridge": 29,
    "android": [],
    "mock": {
      "kinds": [
        "audio"
      ]
    }
  },
  "share.incoming": {
    "capability": "share",
    "kind": "subscribe",
    "minBridge": 29,
    "android": [],
    "mock": {
      "ack": true
    }
  },
  "share.send": {
    "capability": "share",
    "kind": "call",
    "minBridge": 36,
    "android": [],
    "mock": {
      "opened": true
    }
  },
  "godot.start": {
    "capability": "godot",
    "kind": "call",
    "minBridge": 34,
    "android": [
      "CAMERA"
    ],
    "mock": {
      "state": "running",
      "engine": "4.7.2.stable",
      "cached": true
    }
  },
  "godot.stop": {
    "capability": "godot",
    "kind": "call",
    "minBridge": 34,
    "android": [],
    "mock": {
      "state": "stopped"
    }
  },
  "godot.set": {
    "capability": "godot",
    "kind": "call",
    "minBridge": 34,
    "android": [],
    "mock": {
      "ok": true
    }
  },
  "godot.input": {
    "capability": "godot",
    "kind": "call",
    "minBridge": 34,
    "android": [],
    "mock": {
      "ok": true
    }
  },
  "godot.save": {
    "capability": "godot",
    "kind": "call",
    "minBridge": 34,
    "android": [],
    "mock": {
      "name": "portal-1.png",
      "bytes": 245760
    }
  },
  "godot.state": {
    "capability": "godot",
    "kind": "subscribe",
    "minBridge": 34,
    "android": [],
    "mock": {
      "state": "running",
      "fps": 60,
      "width": 1080,
      "height": 2340
    }
  },
  "mesh.start": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 35,
    "android": [
      "BLUETOOTH_SCAN",
      "BLUETOOTH_ADVERTISE",
      "BLUETOOTH_CONNECT",
      "ACCESS_FINE_LOCATION"
    ],
    "mock": {
      "peerID": "anon4f2a",
      "nick": "anon4f2a"
    }
  },
  "mesh.stop": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 35,
    "android": [],
    "mock": {
      "running": false
    }
  },
  "mesh.state": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 35,
    "android": [],
    "mock": {
      "running": true,
      "peerCount": 2,
      "myPeerID": "anon4f2a",
      "nick": "anon4f2a",
      "bridge": false,
      "peers": [
        {
          "peerID": "5aa3",
          "nick": "anon5aa3"
        },
        {
          "peerID": "0f68",
          "nick": "anon0f68"
        }
      ]
    }
  },
  "mesh.setNick": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 35,
    "android": [],
    "mock": {
      "nick": "anon4f2a"
    }
  },
  "mesh.sendPublic": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 35,
    "android": [],
    "mock": {
      "ok": true
    }
  },
  "mesh.sendPrivate": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 35,
    "android": [],
    "mock": {
      "ok": true
    }
  },
  "mesh.bridge": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 46,
    "android": [],
    "mock": {
      "on": true,
      "token": "0000000000000000",
      "peerID": "anon4f2a",
      "nick": "anon4f2a"
    }
  },
  "mesh.call": {
    "capability": "mesh",
    "kind": "call",
    "minBridge": 46,
    "android": [],
    "mock": {
      "ok": true
    }
  },
  "assets.has": {
    "capability": "control",
    "kind": "call",
    "minBridge": 47,
    "android": [],
    "mock": {
      "have": [],
      "missing": []
    }
  },
  "assets.put": {
    "capability": "control",
    "kind": "call",
    "minBridge": 47,
    "android": [],
    "mock": {
      "hash": "",
      "bytes": 0
    }
  },
  "assets.get": {
    "capability": "control",
    "kind": "call",
    "minBridge": 47,
    "android": [],
    "mock": {
      "hash": "",
      "bytes": 0,
      "base64": ""
    }
  },
  "scene.save": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [],
    "mock": {
      "id": "",
      "steps": 0
    }
  },
  "scene.list": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [],
    "mock": {
      "scenes": []
    }
  },
  "scene.drop": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [],
    "mock": {
      "dropped": true
    }
  },
  "scene.run": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [],
    "mock": {
      "running": true
    }
  },
  "trigger.set": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [
      "BLUETOOTH_SCAN",
      "ACCESS_FINE_LOCATION"
    ],
    "mock": {
      "beacon": "",
      "scene": "",
      "listening": true,
      "missing": []
    }
  },
  "trigger.list": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [],
    "mock": {
      "triggers": [],
      "listening": false,
      "missing": []
    }
  },
  "trigger.drop": {
    "capability": "control",
    "kind": "call",
    "minBridge": 50,
    "android": [],
    "mock": {
      "dropped": true,
      "listening": false
    }
  },
  "mesh.peers": {
    "capability": "mesh",
    "kind": "subscribe",
    "minBridge": 35,
    "android": [],
    "mock": {
      "peers": [
        {
          "peerID": "5aa3",
          "nick": "anon5aa3"
        },
        {
          "peerID": "0f68",
          "nick": "мандрівник"
        }
      ]
    }
  },
  "mesh.messages": {
    "capability": "mesh",
    "kind": "subscribe",
    "minBridge": 35,
    "android": [],
    "mock": {
      "msgId": "m1",
      "kind": "public",
      "fromPeerID": "5aa3",
      "nick": "anon5aa3",
      "text": "є хтось поруч?",
      "ts": 0
    }
  },
  "mesh.receipts": {
    "capability": "mesh",
    "kind": "subscribe",
    "minBridge": 35,
    "android": [],
    "mock": {
      "msgId": "d2",
      "state": "read"
    }
  },
  "rf.tx": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 51,
    "android": [],
    "mock": {
      "sent": 1,
      "reps": 1,
      "bytes": 26,
      "channel": 6
    }
  },
  "rf.deauth": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 51,
    "android": [],
    "mock": {
      "sent": 8,
      "reps": 8,
      "ap": "b0:be:76:fd:17:26",
      "client": "ff:ff:ff:ff:ff:ff",
      "channel": 6,
      "frame": "deauth"
    }
  },
  "calendar.add": {
    "capability": "control",
    "kind": "call",
    "minBridge": 51,
    "android": [
      "WRITE_CALENDAR"
    ],
    "mock": {
      "eventId": 1,
      "calendarId": 1,
      "begin": 0,
      "end": 0
    }
  },
  "wmesh.start": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 51,
    "android": [],
    "mock": {}
  },
  "wmesh.state": {
    "capability": "usb",
    "kind": "call",
    "minBridge": 51,
    "android": [],
    "mock": {}
  }
};
