
module.exports.Logr = class Logr {
	constructor(electron = true) {
		if(electron)
			this.Sentry = require("@sentry/electron");
		else
			this.Sentry = require("@sentry/browser");
		this.Sentry.init({
			release: `nova-client@${process.env.VERSION}`,
			environment: process.env.ENVIRONMENT || 'PRODUCTION',
			dsn: process.env.SENTRY_DSN || "",
			// attachStacktrace: true,
			tracesSampleRate: 0.5,
			sampleRate: 5.5,
			// ipcMode: IPCMode.Protocol,
			// debug: true,
		})
	}
	setUser(){
		this.Sentry.setUser({
			key: process.env.KEY ?? 'dev'
		})
	}
	ex(e) {
		// if (Utils.isAppInDevelopment())
		console.log(e)
		try {
			var s = this.Sentry.captureException(e)
			console.log(s)
		} catch (error) {
			console.log(error)
		}
	}
}
