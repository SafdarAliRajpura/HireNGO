// Imported first by server.js: reads server/.env, then turns on error tracking when SENTRY_DSN is
// set, so an error while the rest of the app loads is reported too.
import 'dotenv/config'
import { initMonitoring } from './config/monitoring.js'

initMonitoring()
