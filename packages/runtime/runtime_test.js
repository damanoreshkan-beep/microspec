/* @ts-self-types="./runtime_test.d.ts" */
/**
 * # tests/runtime — the runtime's unit-test barrel, runnable by a consumer
 *
 * One file per module under `packages/runtime/tests/`, imported here so Deno registers every suite the
 * moment the barrel loads. Exported so a consumer tree runs the SAME suites against the pinned core with a
 * one-line local test file (`deno test` refuses a remote URL as a test module — silently, when a local file
 * rides along): the 8n8 node `unit` in a consumer points at `.microspec/tests/unit_test.js`, which is
 * `import "@microspec/core/tests/runtime";`. It exports nothing.
 * @module
 */
import "./tests/apk_test.js";
import "./tests/feed_test.js";
import "./tests/backend_test.js";
import "./tests/sealedfetch_test.js";
import "./tests/tma_test.js";
import "./tests/tone_test.js";
import "./tests/update_test.js";
import "./tests/listing_test.js";
import "./tests/calendar_test.js";
import "./tests/audioresume_test.js";
import "./tests/pair_test.js";
import "./tests/list_test.js";
import "./tests/pixelfx_test.js";
import "./tests/unlink_test.js";
import "./tests/watch_test.js";
import "./tests/candidates_test.js";
import "./tests/product_test.js";
import "./tests/appearance_test.js";
import "./tests/colour_test.js";
import "./tests/console_test.js";
import "./tests/dash_test.js";
import "./tests/deck_test.js";
import "./tests/face_test.js";
import "./tests/fittext_test.js";
import "./tests/geofix_test.js";
import "./tests/globe_test.js";
import "./tests/gesture_test.js";
import "./tests/geomag_test.js";
import "./tests/graph_test.js";
import "./tests/groove_test.js";
import "./tests/hdr_test.js";
import "./tests/i18n_test.js";
import "./tests/locales_test.js";
import "./tests/imagejob_test.js";
import "./tests/intake_test.js";
import "./tests/telemetry_test.js";
import "./tests/usage_test.js";
import "./tests/imgsize_test.js";
import "./tests/manifest_test.js";
import "./tests/mediasession_test.js";
import "./tests/melody_test.js";
import "./tests/orbit_test.js";
import "./tests/overlay_test.js";
import "./tests/permissions_test.js";
import "./tests/playback_test.js";
import "./tests/player_test.js";
import "./tests/qrcode_test.js";
import "./tests/paysheet_test.js";
import "./tests/camstage_test.js";
import "./tests/godotstage_test.js";
import "./tests/machine_test.js";
import "./tests/comb_test.js";
import "./tests/letters_test.js";
import "./tests/near_test.js";
import "./tests/sensors_test.js";
import "./tests/strip_test.js";
import "./tests/shell_test.js";
import "./tests/sitelabel_test.js";
import "./tests/spectrum_test.js";
import "./tests/shape_test.js";
import "./tests/grow_test.js";
import "./tests/breath_test.js";
import "./tests/sse_test.js";
import "./tests/sw_test.js";
import "./tests/theme_test.js";
import "./tests/material_test.js";
import "./tests/tile_test.js";
import "./tests/translate_test.js";
import "./tests/aicore_test.js";
import "./tests/transport_test.js";
import "./tests/urlquery_test.js";
import "./tests/usbsession_test.js";
import "./tests/validate_test.js";
import "./tests/vfilter_test.js";
import "./tests/weather_test.js";
