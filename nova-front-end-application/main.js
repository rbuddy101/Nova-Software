// Modules
let applicationVersion = "1.3.8";
process.env.VERSION = applicationVersion
const bytenode = require('bytenode');
const v8 = require('v8');
const CookieJar = require('./tls/jar')
const {
	randomUUID
} = require('crypto');
process.send = process.send || function () {};
const {
	timer,
	getNewHeaders,
	getFormattedTime,
	getSimpleFormattedTime,
	convertProxy,
	createClient,
	createWMClient,
	getNewPX3,
	getNewPX3Profile,
	getSecChUa,
	setSecChUa,
	getHtmlValue
} = require('./functions/functions');
const Client = require("./tls/client");
const request = require('request');
const log = require('electron-log');
const path = require('path');
const io = require('socket.io-client');
const nativeImage = require('electron').nativeImage
const cheerio = require('cheerio');
const UserAgent = require('user-agents');
const axios = require('axios-https-proxy-fix');
axios.defaults.timeout = 30000;
const fs = require('fs');
var home = require("os").homedir();
let timeNovaOpened;
const API_BASE_URL = process.env.NOVA_API_BASE_URL || "http://127.0.0.1:3000";
const APP_SOCKET_URL = process.env.NOVA_APP_SOCKET_URL || "ws://127.0.0.1:3000";
const MOBILE_AUTH_URL = process.env.NOVA_MOBILE_AUTH_URL || "https://example.com/authenticate-mobile-desktop-socket";
const {
	retrieveAuth
} = require('./analytics');
let storedauthinfo;
console.log = log.log;
Object.assign(console, log.functions);
log.transports.file.level = "debug";
const os = require('os');
const {
	getHWID
} = require('hwid');
const computerName = os.hostname();
const {
	amzBeeBoop,
} = require('./globals');
const {
	app,
	BrowserWindow,
	ipcMain,
	dialog,
	session,
	globalShortcut,
	Menu,
	Notification,
	Tray
} = require('electron');
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService')
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService')
app.disableHardwareAcceleration()
const {
	bestbuyLogin,
	bestbuyBrowser,
	generateBestbuyAccount
} = require('./bestbuy/site-login');
const {
	walmartLogin,
	walmartBrowser,
	generateWalmartAccount
} = require('./walmart/site-login');
const {
	sendTestSuccessWebhook,
	sendAmazonGroupTestWebhook
} = require('./webhooks');
const updater = require('./updater')

module.exports = {
	updateTaskStatus,
	updateProfileStatus,
	playCheckoutSound,
	front_logger,
	sendNewCookies,
	getProfiles,
	updateProfileCookies,
	amazonTesterMain,
	startAmazonCloudTask,
	getHWID,
	reconnectionAuthentication
}

const {
	amazonLogin,
	amazonBrowser,
	generateAmazonAccount,
	stopCluster,
	startCluster,
	returnChrome
} = require('./amazon/site-login');

require('dotenv').config()
const {
	fork,
	exec
} = require('child_process');

var activeTasksFrontEnd = [];

// const sentryy = require('./sentry')
// var sentry = new sentryy.Logr();
var authClient;
async function initAuthClient() {
	authClient = new Client();
	await authClient.init({
		type: "preset",
		preset: "chrome89",
		// proxy: 'http://localhost:8888',

		pinnedCertificates: [
			"19439252e08ab0aadb2a92bf44305ee695343cdcf888a1bb2817f3518fe17f38", //Baltimore CyberTrust Root CF
			"3abbe63daf756c5016b6b85f52015fd8e8acbe277c5087b127a60563a841ed8a", // Baltimore CyberTrust Root CF 
			"218253f37bbf2ed9eeade74f69c8c8747432201e6bc36d5e2d43318be9586d68",
			// 	"619a5fc27d49e953d5d97ccd23f18cc1683f2fc931dc452e6e75498c04af3a53",
			// 	"5c496e1965ab83c0284fa8bc978d9f87e2231a463a5624181d649e1bde5e4193"
		],
	});
}

async function processCheck() {
	let bannedProcesses = ["charles", "mitmproxy", "wireshark", "fiddler", "burp", "cheat engine", "ollydbg", "cutter", "x64dbg",
		"ghidra", "\nprocmon", "resourcehacker", "process explorer", "httpdebugger", "http toolkit"
	]
	let platform = process.platform;
	let activePs = ""
	switch (platform) {
		case 'win32':
			exec("tasklist", (error, stdout, stderr) => {
				activePs = stdout.toLowerCase()
				//console.log(activePs)
			});
			break;
		case 'darwin':
			exec("ps -Ao comm", (error, stdout, stderr) => {
				activePs = stdout.toLowerCase()
				//onsole.log(activePs)
			});
			break;
		case 'linux':
			exec("ps -Ao comm", (error, stdout, stderr) => {
				activePs = stdout.toLowerCase()
				//console.log(activePs)

			});
			break;
	}
	await timer(10000)
	let evil = false
	let badPs = []
	bannedProcesses.forEach(function (p) {
		if (activePs.indexOf(p) !== -1) {
			//console.log("Found Evil Process: " + p)
			evil = true
			badPs.push(p)
		} else {
			//console.log("Did not find: " + p)
		}
	})
	if (evil == true) {
		try {
				response = await axios.post(
				`${API_BASE_URL}/helloworld`,
				`severity=${"high"}&email=${authInfo.email}&key=${authInfo.key}&ip=${authInfo.ip}&version=${authInfo.version}&violation=${JSON.stringify(badPs)}`, {

				});
		} catch (error) {

		}
		app.quit()
	} else {
		let weird = false
		let weirdProcesses = ["varnish", "caddy", "haproxy", "lighttpd", "traefik", "envoy"]
		let weirdFound = []
		try {
			weirdProcesses.forEach(function (p) {
				if (activePs.indexOf(p) !== -1) {
					//console.log("Found Evil Process: " + p)
					weird = true
					weirdFound.push(p)
				} else {
					//console.log("Did not find: " + p)
				}
			})

			if (weird == true) {
				response = await axios.post(
					`${API_BASE_URL}/helloworld`,
					`severity=${"medium"}&email=${authInfo.email}&key=${authInfo.key}&ip=${authInfo.ip}&version=${authInfo.version}&violation=${"User is running weird app(s): " + JSON.stringify(weirdFound)}`, {

					});
			}

		} catch (error) {

		}
	}
}
// DEV Warning log
async function helloWord(authinfo, violation) {
	try {
		ip = await publicIp.v4()
		await axios.post(
			`${API_BASE_URL}/helloworld`,
			`severity=${"high"}&email=${authinfo.email}&key=${authinfo.key}&ip=${ip}&version=${applicationVersion.split(' ')[0]}&violation=${violation}`)
	} catch (error) {
		console.log(error)
	}
}
ipcMain.handle('proxy-check', function () {
	// if (environment != "DEV")
	proxyCheck();
});

async function proxyCheck() {
	try {
		let badIps = []
		let evil = false
		let suspicious = false
		let allProxiesLists = await getProxyLists()
		let allProxies = []
		allProxiesLists.forEach(function (list) {
			try {
				list.items.forEach(function (proxyObj) {
					allProxies.push(proxyObj.value)
				})
				allProxies.push(" ||||| ");
			} catch (error) {

			}
		})
		allProxies = allProxies.join(" ")

		let badProxies = ["127.0.0.1", "0.0.0.0", "localhost:", " 192.168.", await publicIp.v4()]
		badProxies.forEach(function (p) {
			if (allProxies.indexOf(p) !== -1) {
				evil = true
				badIps.push(p)
			}
		})
		if (evil) {
			try {
				response = await axios.post(
					`${API_BASE_URL}/helloworld`,
					`severity=${"high"}&email=${authInfo.email}&key=${authInfo.key}&ip=${authInfo.ip}&version=${authInfo.version}&violation=${"Evil IP(s): " + JSON.stringify(badIps)}`, {});
			} catch (error) {

			}
			app.quit()
		}
	} catch (error) {

	}
}
var TaskProcess;
var WMTaskProcess;
let authInformation;

let AmzTasks = []
let WMTasks = []

// TaskProcess.on('error', function (err) {
// 	sentry2.ex(err)
// 	console.log(err);
// });


function initTaskEngine(TP, site) {
	TP.site = site
	TP.on('close', (code) => {
		console.log(`Task Engine process close all stdio with code ${code}`);
	});

	TP.on('exit', (code) => {
		console.log(`Task Engine process exited with code ${code}`);
	});
	TP.on('disconnect', async function (code) {
		if (code != "0") {
			try {
				console.log(`Task Engine process exited with code ${code}`);
				if (TP.site == "Amazon") {
					TaskProcess = fork(__dirname + '/TaskEngine.js', {
						maxBuffer: 10 * 1024 * 1024 * 1024
					});
					initTaskEngine(TaskProcess, "Amazon")

				} else {
					WMTaskProcess = fork(__dirname + '/TaskEngine.js', {
						maxBuffer: 10 * 1024 * 1024 * 1024
					});
					initTaskEngine(WMTaskProcess, "Walmart")
				}
				console.log("revived task engine")

				await timer(5000)
				getSettings()
				await timer(1000)
				if (TP.site == "Amazon") {
					console.log("Reviving: " + AmzTasks.length)
					//console.log(AmzTasks)
					useThese = JSON.stringify(AmzTasks)
					mainWindow.webContents.executeJavaScript(`document.restartTaskIds(${useThese})`).then(function (response) {
						console.log('Loading Complete')
						//startCluster()
					}).catch(function (err) {
						console.log(err)
					});
				} else {
					console.log("Reviving: " + WMTasks.length)
					useThese = JSON.stringify(WMTasks)
					mainWindow.webContents.executeJavaScript(`document.restartTaskIds(${useThese})`).then(function (response) {
						console.log('Loading Complete')
						//startCluster()
					}).catch(function (err) {
						console.log(err)
					});
				}

			} catch (error) {

			}
		}
	});

	TP.on('message', (message) => {
		try {

			//console.log('Recieved Message From Task Engine')
			switch (message.type) {
				case 'log':
				case 'err':
					console.log(message.msg)
					break;
				case 'exception':
					// var ex = JSON.parse(message.exception)
					// sentry.ex(ex.stack)
					break;
				case 'task-backup':
					try {
						//console.log("Got task backup from backend, total: " + message.tasks.length)
						//console.log(message.tasks)
						if (TP.site == "Amazon") {

							AmzTasks = message.tasks
						} else {
							WMTasks = message.tasks
						}
						//console.log("Backed up active tasks: " + activeTasksFrontEnd.length)
					} catch (error) {
						console.log(error)
					}
					break;
				case 'updateTaskStatus':
					updateTaskStatus(message.task, message.status)

					break;
				case 'front_logger':
					front_logger(message.text, message.status)
					break;
				case 'getProfiles':
					async function returnProfiles() {
						profilesToSend = await getProfiles()
						TP.send({
							type: 'recieveProfiles',
							profiles: profilesToSend
						})
					}
					returnProfiles()
					break;
				case 'playCheckoutSound':
					playCheckoutSound()
					break;
				case 'profiles-test':
					async function testTaskProfilesAmazon(profiles) {
						try {
							profilesArr = []
							profiles.forEach(function (task) {
								profilesArr.push(task.billing_profile)
							})
							console.log('Testing All Profiles From Tasks')
							//console.log(profilesArr)
							perfectProfiles = []
							goodProfiles = []
							okProfiles = []
							badProfiles = []
							for (let i = 0; i < profilesArr.length; i++) {
								try {
									var response = await amazonTesterMain(profilesArr[i], true)
									switch (response) {
										case 'success':
										case 'perfect':
											// console.log(profilesArr[i].id)
											// mainWindow.webContents.executeJavaScript(`$("#profile-${profilesArr[i].id} > li > div.user-inner > div > p.account-status > span.second-label").text("Perfect");`).then(function (response) {}).catch(function (err) {});

											front_logger((profilesArr[i].email + " Tested Perfect"), "good")
											perfectProfiles.push(profilesArr[i].email)
											break;
										case 'good':
											front_logger((profilesArr[i].email + " Tested Good"), "good")

											goodProfiles.push(profilesArr[i].email)
											break;
										case 'ok':
											front_logger((profilesArr[i].email + " Tested Ok"), "good")

											okProfiles.push(profilesArr[i].email)
											break;
										case 'failed':
										case 'bad':
											front_logger((profilesArr[i].email + " Tested Bad"), "error")

											badProfiles.push(profilesArr[i].email)
											break;

									}
								} catch (error) {
									front_logger((profilesArr[i].email + " Tested Bad"), "error")

									badProfiles.push(profilesArr[i].email)

								}
							}

							sendAmazonGroupTestWebhook(perfectProfiles, goodProfiles, okProfiles, badProfiles, global_settings.discord_webhook)
						} catch (error) {
							console.log(error)
						}
					}
					testTaskProfilesAmazon(message.profiles)
					break;
				case 'emit':
					socket.emit('hook', message.task, applicationVersion)
					mainWindow.webContents.executeJavaScript(`console.log(document["${message.task.site.toLowerCase()}Tasks"].checkouts);`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`document["${message.task.site.toLowerCase()}Tasks"].checkouts++;`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`$('#SiteTable[data-module="${message.task.site.toLowerCase()}"] div.site-checkouts > h4').text(document["${message.task.site.toLowerCase()}Tasks"].checkouts); $('#SiteTable[data-module="${message.task.site.toLowerCase()}"] div.site-checkouts > h4').css('color', '#4effac');`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`$('#${message.task.module}-${message.task.profileid} div.sku-checkouts > h4').text(Number($('#${message.task.module}-${message.task.profileid} div.sku-checkouts > h4').text()) + 1);  $('#${message.task.module}-${message.task.profileid} div.sku-checkouts > h4').css('color', '#4effac');`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`$('#${message.task.sku} div.sku-checkouts > h4').text(Number($('#${message.task.sku} div.sku-checkouts > h4').text()) + 1); $('#${message.task.sku} div.sku-checkouts > h4').css('color', '#4effac');`).then(function (response) {}).catch(function (err) {});
					break;
				case 'restock-emit':
					socket.emit('client-restock', message.item)
					break;
				case 'carted':
					mainWindow.webContents.executeJavaScript(`document["${message.site}Tasks"].carted++;`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`$('#SiteTable[data-module="${message.site}"] div.site-carts > h4').text(document["${message.site}Tasks"].carted); $('#SiteTable[data-module="${message.site}"] div.site-carts > h4').css('color', '#ffbc59');`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`$('#${message.module}-${message.profileid} div.sku-carts > h4').text(Number($('#${message.module}-${message.profileid} div.sku-carts > h4').text()) + 1);  $('#${message.module}-${message.profileid} div.sku-carts > h4').css('color', '#ffbc59');`).then(function (response) {}).catch(function (err) {});
					mainWindow.webContents.executeJavaScript(`$('#${message.sku} div.sku-carts > h4').text(Number($('#${message.sku} div.sku-carts > h4').text()) + 1); $('#${message.sku} div.sku-carts > h4').css('color', '#ffbc59');`).then(function (response) {}).catch(function (err) {});
					break;
			}
		} catch (error) {
			console.log(error)
		}
	});
}

function startAmazonCloudTask(item) {
	TaskProcess.send({
		type: 'restock',
		item: item
	})

}
const workerpool = require('workerpool');

// create a worker pool using an external worker script
const pool = workerpool.pool(__dirname + '/uiThreads.js');
const authsocket = require('./auth-socket');

let authInfo;

// LOCAL CONFIG 
const serverUrl = process.env.SERVER_URL || 'https://www.novaauth.com';
const authUrl = process.env.AUTH_SERVER || "example.com";
const environment = process.env.ENVIRONMENT || 'PRODUCTION';
console.log('running on ' + environment + " mode with url " + serverUrl)
// grab the computer's hardware id
const blacklistedHWIDs = []
let hwid;
getHWID().then(function (id) {
	hwid = id;
	if (blacklistedHWIDs.includes(hwid)) {
		async function close() {
			dialog.showErrorBox("Warning", "This machine is blocked from running Nova. Closing...");
			app.quit();
		}
		close();
	}
})

let networkStatus = {
	activeUsers: 'OFFLINE'
}

const publicIp = require('public-ip');
const {
	execPath
} = require('process');

async function cloudConnect(authinfo) {
	authinfo.ip = await publicIp.v4().then(function (ip) {
		return ip;
	});
	bot_version = applicationVersion.split(' ')[0]
	authInfo.version = bot_version;
	authinfo.version = bot_version;
	authInfo.hwid = hwid;
	authinfo.hwid = hwid;
	//console.log(authinfo)
	user_auth = authinfo
	socket = io(APP_SOCKET_URL, {
		// socket = io("ws://localhost:3000", {
		reconnectionDelayMax: 3000,
		reconnectionAttempts: 'Infinity',
		upgrade: false,
		transports: ['websocket'],
		auth: {
			token: authinfo
		}
	}, );
	let platform = process.platform;
	switch (platform) {
		case 'win32':
			TaskProcess = fork(__dirname + '/TaskEngine.js', {
				maxBuffer: 10 * 1024 * 1024 * 1024,
				//execPath: (__dirname + '/winDeps/node')

			});
			WMTaskProcess = fork(__dirname + '/TaskEngine.js', {
				maxBuffer: 10 * 1024 * 1024 * 1024,
				//execPath: (__dirname + '/winDeps/node')

			});
			break;
		case 'darwin':
			TaskProcess = fork(__dirname + '/TaskEngine.js', {
				maxBuffer: 10 * 1024 * 1024 * 1024


			});
			WMTaskProcess = fork(__dirname + '/TaskEngine.js', {
				maxBuffer: 10 * 1024 * 1024 * 1024


			});
			break;
		case 'linux':
			TaskProcess = fork(__dirname + '/TaskEngine.js', {
				maxBuffer: 10 * 1024 * 1024 * 1024

			});
			WMTaskProcess = fork(__dirname + '/TaskEngine.js', {
				maxBuffer: 10 * 1024 * 1024 * 1024

			});
			break;
	}

	initTaskEngine(TaskProcess, "Amazon")
	initTaskEngine(WMTaskProcess, "Walmart")
	socket.on('connect', function () {
		console.log("Connected to Monitors")
		socket.sendBuffer = [];
	});
	console.log(
		getSecChUa())
	socket.on('disconnect', function () {
		console.log("Lost Connection to Monitors")
		networkStatus = {
			activeUsers: 'Offline'
		}
		socket.sendBuffer = [];
	});
	socket.on('get-cookies', function () {
		needs_update = true
	})

	socket.on('update-bot', function () {
		updater(unbindKey);
	})


	socket.on('network-update', function (netUpdate) {
		//console.log('Current Nova User Count:' + netUpdate.activeUsers)
		networkStatus = netUpdate
	})
	socket.on('restock', function (item) {
		// console.log("Got Restock for: " + item.sku)
		// console.log(item)
		try {
			TaskProcess.send({
				type: 'restock',
				item: item
			})
			// front_logger((item.sku + ' Restock ' + getFormattedTime()), 'good')
		} catch (error) {
			console.log(error)
		}
	})
	socket.on('walmart-restock', function (item) {
		try {
			WMTaskProcess.send({
				type: 'walmart-restock',
				item: item
			})
			// front_logger((item.sku + ' Restock ' + getFormattedTime()), 'good')
		} catch (error) {
			console.log(error)
		}
	})
	socket.on('freebie-restock', function (item) {
		try {
			TaskProcess.send({
				type: 'freebie-restock',
				item: item
			})
			// front_logger((item.sku + ' Restock ' + getFormattedTime()), 'good')
		} catch (error) {
			console.log(error)
		}
	})
	socket.on('quit', function () { //use if connection is on monitors but not auth
		console.log('Bot closed by monitors');
		app.quit();
	})
	socket.on('alert', function (msg) { //send alert from monitors
		let dialog_options = {
			title: 'Nova',
			message: msg.title,
			detail: msg.content
		};
		dialog.showMessageBox(dialog_options);
	})
	socket.on("secchua", function (msg) {
		setSecChUa(msg);
		// console.log("got:")
		// console.log(getSecChUa());
	})
	return socket
}

var monitor_ailve = false
var needs_update = false

function sendProfileCookies(cookies) {
	//console.log(cookies)
	//console.log(cookies.cookieString)
	socket.emit('cookies', {
		cookie: cookies.cookieString,
		addressID: cookies.addressID,
		module: cookies.module
	})
}

async function sendNewCookies(cookies) {
	try {
		//console.log(cookies)
		console.log('Updating Cloud Cookies')
		socket.emit('cookies', {
			cookie: cookies.cookieString,
			addressID: cookies.addressID,
			module: cookies.module
		})
	} catch (error) {
		console.log(error)
	}
}

async function getProfiles() {
	return mainWindow.webContents.executeJavaScript(`localStorage.getItem('profile-items')`).then(function (profiles) {
		return JSON.parse(profiles);
		//console.log('')
	})
}

async function getProxyLists() {
	return mainWindow.webContents.executeJavaScript(`localStorage.getItem('proxy-items')`).then(function (profiles) {
		return JSON.parse(profiles);
		//console.log('')
	})
}

async function updateProfileCookies(profiles) {
	mainWindow.webContents.executeJavaScript(`localStorage.setItem('profile-items', '${profiles}')`).then(function (res) {
		//console.log('')
	}).catch(function (err) {
		console.log(err)
	})
}

async function clearCart(profile, client) {
	try {
		if (profile.proxy == null || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {
			var proxy = "";
		} else if (profile.proxy.indexOf('http') == -1) {
			var SplitProxy = profile.proxy.split(':');
			if (SplitProxy.length == 4) {
				var proxy_ip = SplitProxy[0]
				var proxy_port = SplitProxy[1]
				var proxy_user = SplitProxy[2]
				var proxy_pass = SplitProxy[3]

				var proxy = `http://${proxy_user}:${proxy_pass}@${proxy_ip}:${proxy_port}`
			} else {
				var proxy_ip = SplitProxy[0]
				var proxy_port = SplitProxy[1]

				var proxy = `http://${proxy_ip}:${proxy_port}`
			}
		}
		if (proxy !== '') {
			await client.changeProxy(proxy);
		}
		var response = await client.request({
			"url": `https://www.amazon.${profile.domain}/gp/cart/view.html?ref_=nav_cart`,
			"headers": [
				["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
				["accept-language", "en-US,en;q=0.9,la;q=0.8"],
				["downlink", "5.75"],
				["ect", "4g"],
				["rtt", "50"],
				['User-Agent', profile.user_agent.string],
				["sec-ch-ua-mobile", "?0"],
				["sec-fetch-dest", "document"],
				["sec-fetch-mode", "navigate"],
				["sec-fetch-site", "none"],
				["sec-fetch-user", "?1"],
				["upgrade-insecure-requests", "1"],
				["cookie", profile.cookieString]
			],
			"body": null,
			"method": "GET",
		});

		var body = response.body;
		$ = cheerio.load(body);
		var requestID = encodeURIComponent($('#activeCartViewForm > input[name="requestID"]').attr('value'));
		var timeStamp = encodeURIComponent($('#activeCartViewForm > input[name="timeStamp"]').attr('value'));
		var token = encodeURIComponent($('#activeCartViewForm > input[name="token"]').attr('value'));
		var itemIdArr = [];
		$('#activeCartViewForm input[data-action="delete"]').map(function (i, el) {
			itemIdArr.push(encodeURIComponent($(this).attr('name').substring(14)));
		})
		if (itemIdArr.length != 0) {
			console.log("Items found in cart. Removing...")
			for (let i = 0; i < itemIdArr.length; i++) {
				await client.request({
					"url": `https://www.amazon.${profile.domain}/cart/ref=ox_sc_cart_actions_1`,
					"headers": [
						["accept", "application/json, text/javascript, */*; q=0.01"],
						["accept-language", "en-US,en;q=0.9,la;q=0.8"],
						["content-type", "application/x-www-form-urlencoded; charset=UTF-8;"],
						["downlink", "5.8"],
						["ect", "4g"],
						["rtt", "50"],
						['User-Agent', profile.user_agent.string],
						["sec-ch-ua-mobile", "?0"],
						["sec-fetch-dest", "empty"],
						["sec-fetch-mode", "cors"],
						["sec-fetch-site", "same-origin"],
						["x-aui-view", "Desktop"],
						["x-requested-with", "XMLHttpRequest"],
						["cookie", profile.cookieString],
						["referrer", "https://www.amazon.com/gp/cart/view.html?ref_=nav_cart"]
					],
					"body": `hasMoreItems=true&timeStamp=${timeStamp}&token=${token}&requestID=${requestID}&closeAddonUpsell=1&submit.cart-actions=1&pageAction=cart-actions&actionPayload=%5B%7B%22type%22%3A%22DELETE_START%22%2C%22payload%22%3A%7B%22itemId%22%3A%22${itemIdArr[i]}%22%2C%22list%22%3A%22activeItems%22%2C%22relatedItemIds%22%3A%5B%5D%2C%22isPrimeAsin%22%3Afalse%7D%7D%5D&displayedSavedItemNum=0`,
					"method": "POST"
				});
			}
		}

		return {
			status: 'success'
		}
	} catch (error) {
		console.log(error)
		console.log('Error clearing cart.')
		if (error.indexOf("407") !== -1 || error.indexOf("connection attempt") !== -1) {
			console.log("Proxy error")
			return {
				status: 'proxy-error'
			}
		}
		return {
			status: 'error'
		}
	};
}

async function walmartTesterMain(profile, isAll) {
	try {
		// if (!isAll) {
		// 	profile = JSON.parse(profile);
		// }
		if (!profile.domain) {
			profile.domain = 'com';
		}

		var client = await createWMClient();

		var proxy = '';
		if (profile.proxy === 'local' || profile.proxy === '' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {

		} else if (profile.proxy.indexOf('http') == -1) {
			let SplitProxy = profile.proxy.split(':');
			if (SplitProxy.length == 4) {
				proxy = `http://${SplitProxy[2]}:${SplitProxy[3]}@${SplitProxy[0]}:${SplitProxy[1]}`
			} else {
				proxy = `http://${SplitProxy[0]}:${SplitProxy[1]}`
			}
		} else {
			SplitProxy = profile.proxy.split('://');
			SplitProxy = SplitProxy[1].split('@');
			proxy = {
				protocol: 'http',
				host: SplitProxy[1].split(':')[0],
				port: SplitProxy[1].split(':')[1],
				auth: {
					username: SplitProxy[0].split(':')[0],
					password: SplitProxy[0].split(':')[1]
				}
			}
			proxy = `http://${SplitProxy[0].split(':')[0]}:${SplitProxy[0].split(':')[1]}@${SplitProxy[1].split(':')[0]}:${SplitProxy[1].split(':')[1]}`
		}
		var localip = await publicIp.v4()
		if (proxy.indexOf("localhost:") !== -1 || proxy.indexOf(localip) !== -1) {
			try {
				response = await axios.post(`${API_BASE_URL}/helloworld`,
					`severity=${"high"}&email=${authInfo.email}&key=${authInfo.key}&ip=${authInfo.ip}&version=${authInfo.version}&violation=profile Local IP`, {});
			} catch (error) {}
			app.quit()
		}
		console.log(proxy)


		let captchaSolveAttempts = 0;
		let cookieString = profile.cookieString;
		while (captchaSolveAttempts < 2) {
			try {
				var randID = randomUUID();
				var response = await client.request({
					method: "POST",
					url: "https://www.walmart.com/orchestra/home/graphql",
					headers: getNewHeaders([
						["accept", "application/json"],
						["content-type", "application/json"],
						["device_profile_ref_id", randomUUID()],
						["sec-ch-ua", getSecChUa()],
						["user-agent", profile.user_agent.string],
						["service-worker-navigation-preload", "true"],
						["wm_mp", "true"],
						["wm_qos.correlation_id", randID],
						["x-apollo-operation-name", "GetWalletPayments"],
						["x-enable-server-timing", "1"],
						["x-latency-trace", "1"],
						["x-o-ccm", "server"],
						["x-o-correlation-id", randID],
						["x-o-gql-query", "query GetWalletPayments"],
						["x-o-market", "us"],
						["x-o-platform", "rweb"],
						["x-o-platform-version", "main-496-bb268d"],
						["x-o-segment", "oaoh"],
						["Referer", "https://www.walmart.com/wallet"],
						["Referrer-Policy", "strict-origin-when-cross-origin"],
						["cookie", cookieString]
					]),
					body: "{\"query\":\"query GetWalletPayments{wallet{paymentGroups{type message payments{...CreditCardFragment...GiftCardFragment...EbtCardFragment...DsCardFragment}}capOneStatus}}fragment CreditCardFragment on CreditCard{__typename firstName lastName nameOnCard phone addressLineOne addressLineTwo city state postalCode cardType expiryYear expiryMonth lastFour id isDefault isExpired needVerifyCVV isEditable capOneProperties{shouldPromptForLink}linkedCard{availableCredit currentCreditBalance currentMinimumAmountDue minimumPaymentDueDate statementBalance statementDate rewards{rewardsBalance rewardsCurrency cashValue cashDisplayValue canRedeem}links{linkMethod linkHref linkType}}}fragment GiftCardFragment on GiftCard{__typename balance{cardBalance}displayLabel id lastFour showAutoProvisionMessage sender}fragment EbtCardFragment on EBTCard{__typename id lastFour firstName lastName}fragment DsCardFragment on DsCard{__typename balance{cardBalance}displayLabel id lastFour dsCardType cardName expiryMonth expiryYear}\",\"variables\":{}}"
				})
				try {
					response.body = JSON.parse(response.body);
					if (typeof response.body.redirectUrl !== "undefined" || (typeof response.headers.headers['location'] !== 'undefined' && response.headers.headers['location'][0].indexOf("blocked") != -1)) {
						if (captchaSolveAttempts < 2) {
							captchaSolveAttempts++;
							var capRes = await getNewPX3Profile(profile, client, cookieString, 'hold');
							if (capRes.success) {
								cookieString = capRes.cookieString;
								profile.user_agent.string = capRes.ua;
								continue;
							} else {
								return 'failed';
							}
						} else {
							console.log(`${profile.email} | Solved 10 captchas and failed`);
							return 'failed';
						}
					}
					if (response.body.data.wallet.paymentGroups[0].payments.length > 0) {
						console.log(`${profile.email} | Good -> more than 0 cards.`);
						if (response.body.data.wallet.paymentGroups[0].payments[0].lastFour != profile.card_number.substr(profile.card_number.length - 4)) {
							console.log(`${profile.email} | The first card on the account doesn't match the nova profile`);
							front_logger(`${profile.email} | The first card on the account doesn't match the nova profile`, "warning");
							if (!isAll) {
								let dialog_options = {
									title: 'Profile Test Failed',
									message: profile.email,
									detail: `The first card on the account doesn't match the nova profile.`
								};
								dialog.showMessageBox(dialog_options);
							}
							return 'failed';
						}
					} else {
						console.log(`${profile.email} | 0 cards on the account.`);
						front_logger(`${profile.email} | No default card.`, "warning");
						if (!isAll) {
							let dialog_options = {
								title: 'Profile Test Failed',
								message: profile.email,
								detail: `No default card.`
							};
							dialog.showMessageBox(dialog_options);
						}
						return 'failed';
					}
				} catch (err) {
					console.log(err);
					if (!isAll) {
						let dialog_options = {
							title: 'Profile Test Failed',
							message: profile.email,
							detail: `err`
						};
						dialog.showMessageBox(dialog_options);
					}
					return 'failed';
				}
				randID = randomUUID();
				response = await client.request({
					url: "https://www.walmart.com/orchestra/cartxo/graphql",
					"headers": getNewHeaders([
						["accept", "application/json"],
						["content-type", "application/json"],
						["device_profile_ref_id", randomUUID()],
						["sec-ch-ua", "\" Not A;Brand\";v=\"99\", \"Chromium\";v=\"99\", \"Google Chrome\";v=\"99\""],
						["user-agent", profile.user_agent.string],
						["service-worker-navigation-preload", "true"],
						["wm_mp", "true"],
						["wm_page_url", "https://www.walmart.com/account/delivery-addresses"],
						["wm_qos.correlation_id", randID],
						["x-apollo-operation-name", "MergeAndGetCart"],
						["x-enable-server-timing", "1"],
						["x-latency-trace", "1"],
						["x-o-ccm", "server"],
						["x-o-correlation-id", randID],
						["x-o-gql-query", "mutation MergeAndGetCart"],
						["x-o-market", "us"],
						["x-o-platform", "rweb"],
						["x-o-platform-version", "main-496-bb268d"],
						["x-o-segment", "oaoh"],
						["Referer", "https://www.walmart.com/account/delivery-addresses"],
						["Referrer-Policy", "strict-origin-when-cross-origin"],
						["cookie", cookieString]
					]),
					"body": "{\"query\":\"mutation MergeAndGetCart( $input:MergeAndGetCartInput! $detailed:Boolean! $includePartialFulfillmentSwitching:Boolean! = false $enableAEBadge:Boolean! = false $includeQueueing:Boolean! = false $includeExpressSla:Boolean! = false $enableACCScheduling:Boolean! = false $includeWeeklyReservation:Boolean! = false ){mergeAndGetCart(input:$input){id checkoutable customer{id isGuest}cartGiftingDetails{isGiftOrder hasGiftEligibleItem isAddOnServiceAdjustmentNeeded isWalmartProtectionPlanPresent isAppleCarePresent}addressMode lineItems{id quantity quantityString quantityLabel createdDateTime isWplusEarlyAccess isEventActive isSubstitutionSelected eventType discounts @include(if:$detailed){key displayValue displayLabel value terms subType}displayAddOnServices selectedAddOnServices{offerId quantity groupType error{code upstreamErrorCode errorMsg}}isPreOrder @include(if:$detailed) bundleComponents{offerId quantity}selectedVariants @include(if:$detailed){name value}registryId registryInfo{registryId registryType}fulfillmentPreference priceInfo{priceDisplayCodes{showItemPrice priceDisplayCondition finalCostByWeight}itemPrice{...merge_lineItemPriceInfoFragment}wasPrice{...merge_lineItemPriceInfoFragment}unitPrice{...merge_lineItemPriceInfoFragment}linePrice{...merge_lineItemPriceInfoFragment}}product{itemType offerId isSubstitutionEligible isAlcohol @include(if:$detailed) name @include(if:$detailed) sellerType @include(if:$detailed) usItemId addOnServices @include(if:$detailed){serviceType serviceTitle serviceSubTitle groups{groupType groupTitle assetUrl shortDescription unavailabilityReason services{displayName selectedDisplayName offerId currentPrice{priceString price}serviceMetaData}}}imageInfo @include(if:$detailed){thumbnailUrl}sellerId @include(if:$detailed) sellerName @include(if:$detailed) hasSellerBadge @include(if:$detailed) orderLimit @include(if:$detailed) orderMinLimit @include(if:$detailed) weightUnit @include(if:$detailed) weightIncrement @include(if:$detailed) salesUnit salesUnitType fulfillmentType @include(if:$detailed) fulfillmentSpeed @include(if:$detailed) fulfillmentTitle @include(if:$detailed) classType @include(if:$detailed) rhPath @include(if:$detailed) availabilityStatus @include(if:$detailed) brand @include(if:$detailed) category @include(if:$detailed){categoryPath}departmentName @include(if:$detailed) configuration @include(if:$detailed) snapEligible @include(if:$detailed) preOrder @include(if:$detailed){isPreOrder}badges @include(if:$enableAEBadge){...BadgesFragment}shippingOption{shipPrice{priceString}}shopSimilar @include(if:$detailed)}wirelessPlan @include(if:$detailed){planId mobileNumber postPaidPlan{...merge_postpaidPlanDetailsFragment}}fulfillmentSourcingDetails @include(if:$detailed){currentSelection requestedSelection fulfillmentBadge}expiresAt @include(if:$includeQueueing) showExpirationTimer @include(if:$includeQueueing)}fulfillment{intent accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}storeId displayStoreSnackBarMessage homepageBookslotDetails{title subTitle expiryText expiryTime slotExpiryText}deliveryAddress{addressLineOne addressLineTwo city state postalCode firstName lastName id}fulfillmentItemGroups @include(if:$detailed){...on FCGroup{__typename defaultMode collapsedItemIds startDate endDate checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}shippingOptions{__typename itemIds availableShippingOptions{__typename id shippingMethod deliveryDate price{__typename displayValue value}label{prefix suffix}isSelected isDefault slaTier}}hasMadeShippingChanges slaGroups{__typename label sellerGroups{__typename id name isProSeller type catalogSellerId shipOptionGroup{__typename deliveryPrice{__typename displayValue value}itemIds shipMethod @include(if:$detailed)}}warningLabel}}...on SCGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}}...on DigitalDeliveryGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}}...on Unscheduled{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}isSpecialEvent @include(if:$enableAEBadge)}...on AutoCareCenter{__typename defaultMode collapsedItemIds startDate endDate accBasketType checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accFulfillmentGroups @include(if:$enableACCScheduling){collapsedItemIds itemGroupType reservation{...merge_reservationFragment}suggestedSlotAvailability{...merge_suggestedSlotAvailabilityFragment}itemGroups{__typename label itemIds}}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}...on MPGroup{__typename defaultMode collapsedItemIds checkoutable checkoutableErrors{code shouldDisableCheckout itemIds upstreamErrors{offerId upstreamErrorCode}}priceDetails{subTotal{...merge_priceTotalFields}}itemGroups{__typename label itemIds}accessPoint{...merge_accessPointFragment}reservation{...merge_reservationFragment}fulfillmentSwitchInfo{fulfillmentType benefit{type price itemCount date isWalmartPlusProgram @include(if:$detailed)}partialItemIds @include(if:$includePartialFulfillmentSwitching)}}}suggestedSlotAvailability @include(if:$detailed){...merge_suggestedSlotAvailabilityFragment}}priceDetails{subTotal{value displayValue label @include(if:$detailed) key @include(if:$detailed) strikeOutDisplayValue @include(if:$detailed) strikeOutValue @include(if:$detailed)}fees @include(if:$detailed){...merge_priceTotalFields}taxTotal @include(if:$detailed){...merge_priceTotalFields}grandTotal @include(if:$detailed){...merge_priceTotalFields}belowMinimumFee @include(if:$detailed){...merge_priceTotalFields}minimumThreshold @include(if:$detailed){value displayValue}ebtSnapMaxEligible @include(if:$detailed){displayValue value}}affirm @include(if:$detailed){isMixedPromotionCart message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}nonAffirmGroup{...nonAffirmGroupFields}affirmGroups{...on AffirmItemGroup{__typename message{description termsUrl imageUrl monthlyPayment termLength isZeroAPR}flags{type displayLabel}name label itemCount itemIds defaultMode}}}migrationLineItems @include(if:$detailed){quantity quantityLabel quantityString accessibilityQuantityLabel offerId usItemId productName thumbnailUrl addOnService priceInfo{linePrice{value displayValue}}selectedVariants{name value}}checkoutableErrors{code shouldDisableCheckout itemIds}checkoutableWarnings @include(if:$detailed){code itemIds}operationalErrors{offerId itemId requestedQuantity adjustedQuantity code upstreamErrorCode}cartCustomerContext{...cartCustomerContextFragment}}}fragment merge_lineItemPriceInfoFragment on Price{displayValue value}fragment merge_postpaidPlanDetailsFragment on PostPaidPlan{espOrderSummaryId espOrderId espOrderLineId warpOrderId warpSessionId devicePayment{...merge_postpaidPlanPriceFragment}devicePlan{price{...merge_postpaidPlanPriceFragment}frequency duration annualPercentageRate}deviceDataPlan{...merge_deviceDataPlanFragment}}fragment merge_deviceDataPlanFragment on DeviceDataPlan{carrierName planType expiryTime activationFee{...merge_postpaidPlanPriceFragment}planDetails{price{...merge_postpaidPlanPriceFragment}frequency name}agreements{...merge_agreementFragment}}fragment merge_postpaidPlanPriceFragment on PriceDetailRow{key label displayValue value strikeOutDisplayValue strikeOutValue info{title message}}fragment merge_agreementFragment on CarrierAgreement{name type format value docTitle label}fragment merge_priceTotalFields on PriceDetailRow{label displayValue value key strikeOutDisplayValue strikeOutValue}fragment merge_accessPointFragment on AccessPoint{id assortmentStoreId name nodeAccessType fulfillmentType fulfillmentOption displayName timeZone address{addressLineOne addressLineTwo city postalCode state phone}}fragment merge_suggestedSlotAvailabilityFragment on SuggestedSlotAvailability{isPickupAvailable isDeliveryAvailable nextPickupSlot{startTime endTime slaInMins}nextDeliverySlot{startTime endTime slaInMins}nextUnscheduledPickupSlot{startTime endTime slaInMins}nextSlot{__typename...on RegularSlot{fulfillmentOption fulfillmentType startTime}...on DynamicExpressSlot{fulfillmentOption fulfillmentType startTime slaInMins}...on UnscheduledSlot{fulfillmentOption fulfillmentType startTime unscheduledHoldInDays}...on InHomeSlot{fulfillmentOption fulfillmentType startTime}}}fragment merge_reservationFragment on Reservation{expiryTime isUnscheduled isWeeklyReservation @include(if:$includeWeeklyReservation) expired showSlotExpiredError reservedSlot{__typename...on RegularSlot{id price{total{value displayValue}expressFee{value displayValue}baseFee{value displayValue}memberBaseFee{value displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}...on DynamicExpressSlot{id price{total{value displayValue}expressFee{value displayValue}baseFee{value displayValue}memberBaseFee{value displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata available sla @include(if:$includeExpressSla){value displayValue}slaInMins maxItemAllowed supportedTimeZone isAlcoholRestricted}...on UnscheduledSlot{price{total{value displayValue}expressFee{value displayValue}baseFee{value displayValue}memberBaseFee{value displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata unscheduledHoldInDays supportedTimeZone}...on InHomeSlot{id price{total{value displayValue}expressFee{value displayValue}baseFee{value displayValue}memberBaseFee{value displayValue}}accessPointId fulfillmentOption startTime fulfillmentType slotMetadata endTime available supportedTimeZone isAlcoholRestricted}}}fragment nonAffirmGroupFields on NonAffirmGroup{label itemCount itemIds collapsedItemIds}fragment cartCustomerContextFragment on CartCustomerContext{isMembershipOptedIn isEligibleForFreeTrial membershipData{isActiveMember isPaidMember}paymentData{hasCreditCard hasCapOne hasDSCard hasEBT isCapOneLinked showCapOneBanner}}fragment BadgesFragment on UnifiedBadge{flags{__typename...on BaseBadge{id text key query}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought criteria{name value}}}labels{__typename...on BaseBadge{id text key}...on PreviouslyPurchasedBadge{id text key lastBoughtOn numBought}}tags{__typename...on BaseBadge{id text key}...on PreviouslyPurchasedBadge{id text key}}}\",\"variables\":{\"input\":{\"cartId\":null,\"strategy\":\"MERGE\"},\"detailed\":false,\"includePartialFulfillmentSwitching\":true,\"enableAEBadge\":true,\"includeQueueing\":true,\"includeExpressSla\":true,\"enableACCScheduling\":false,\"includeWeeklyReservation\":false}}",
					"method": "POST"
				});
				try {
					response.body = JSON.parse(response.body);
					if (typeof response.body.redirectUrl !== "undefined" || (typeof response.headers.headers['location'] !== 'undefined' && response.headers.headers['location'][0].indexOf("blocked") != -1)) {
						if (captchaSolveAttempts < 2) {
							captchaSolveAttempts++;
							var capRes = await getNewPX3Profile(profile, client, cookieString, 'hold');
							if (capRes.success) {
								cookieString = capRes.cookieString;
								profile.user_agent.string = capRes.ua;
								continue;
							} else {
								return 'failed';
							}
						} else {
							console.log(`${profile.email} | Solved 10 captchas and failed`);
							return 'failed';
						}
					}
					if (response.body.errors || !response.body.data.mergeAndGetCart.fulfillment.deliveryAddress) {
						console.log(`${profile.email} | No default delivery address.`);
						front_logger(`${profile.email} | No default delivery address.`, "warning");
						if (!isAll) {
							let dialog_options = {
								title: 'Profile Test Failed',
								message: profile.email,
								detail: `No default delivery address.`
							};
							dialog.showMessageBox(dialog_options);
						}
						return 'failed';
					} else {
						console.log(`${profile.email} | Has default delivery address.`);
					}
				} catch (error) {
					console.log(`${profile.email} | No default delivery address.`);
					front_logger(`${profile.email} | No default delivery address.`, "warning");
					if (!isAll) {
						let dialog_options = {
							title: 'Profile Test Failed',
							message: profile.email,
							detail: `No default delivery address.`
						};
						dialog.showMessageBox(dialog_options);
					}
					return 'failed';
				}
			} catch (error) {
				console.log(error);
				if (!isAll) {
					let dialog_options = {
						title: 'Profile Test Failed',
						message: profile.email,
						detail: `err`
					};
					dialog.showMessageBox(dialog_options);
				}
				return 'failed';
			}
			return 'success';
		}
	} catch (err) {
		console.log(err);
		if (!isAll) {
			let dialog_options = {
				title: 'Profile Test Failed',
				message: profile.email,
				detail: `err`
			};
			dialog.showMessageBox(dialog_options);
		}
		return 'failed';
	}
}

async function amazonTesterMain(profile, isAll) {
	try {
		// if (!isAll) {
		// 	profile = JSON.parse(profile);
		// }
		if (!profile.domain) {
			profile.domain = 'com';
		}

		var client = await createClient();

		userAgentMobile = new UserAgent({
			deviceCategory: 'mobile'
		}).toString()
		userAgentDesktop = new UserAgent({
			deviceCategory: 'desktop'
		}).toString()

		userAgents = [userAgentMobile, userAgentDesktop]

		profile.user_agent.string = userAgents[Math.floor(Math.random() * userAgents.length)]
		let headers = [
			["accept", "*/*"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9"],
			["content-type", "application/x-www-form-urlencoded"],
			["x-amz-checkout-entry-referer-url", `https://www.amazon.com/gp/buyagain?ref_=navm_em_mobile_menu_buy_again_0_1_1_4`],
			["x-amz-support-custom-signin", "1"],
			["x-amz-turbo-checkout-dp-url", `https://www.amazon.com/gp/buyagain?ref_=navm_em_mobile_menu_buy_again_0_1_1_4`],
			["x-requested-with", "XMLHttpRequest"],
			["x-amz-checkout-csrf-token", profile.sid],
			['user-agent', profile.user_agent.string],
			["cookie", profile.cookieString]
		]
		var proxy = '';
		if (profile.proxy === 'local' || profile.proxy === '' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {

		} else if (profile.proxy.indexOf('http') == -1) {
			let SplitProxy = profile.proxy.split(':');
			if (SplitProxy.length == 4) {
				proxy = `http://${SplitProxy[2]}:${SplitProxy[3]}@${SplitProxy[0]}:${SplitProxy[1]}`
			} else {
				proxy = `http://${SplitProxy[0]}:${SplitProxy[1]}`
			}
		} else {
			SplitProxy = profile.proxy.split('://');
			SplitProxy = SplitProxy[1].split('@');
			proxy = {
				protocol: 'http',
				host: SplitProxy[1].split(':')[0],
				port: SplitProxy[1].split(':')[1],
				auth: {
					username: SplitProxy[0].split(':')[0],
					password: SplitProxy[0].split(':')[1]
				}
			}
			proxy = `http://${SplitProxy[0].split(':')[0]}:${SplitProxy[0].split(':')[1]}@${SplitProxy[1].split(':')[0]}:${SplitProxy[1].split(':')[1]}`
		}
		var localip = await publicIp.v4()
		if (proxy.indexOf("localhost:") !== -1 || proxy.indexOf(localip) !== -1) {
			try {
				response = await axios.post(`${API_BASE_URL}/helloworld`,
					`severity=${"high"}&email=${authInfo.email}&key=${authInfo.key}&ip=${authInfo.ip}&version=${authInfo.version}&violation=profile Local IP`, {});
			} catch (error) {}
			app.quit()
		}
		console.log(proxy)
		async function testRequest(profile, headers, proxy) {
			var items_arr = []
			switch (profile.domain) {
				case 'ca':
					items_arr = [{
							sku: 'B07XJ8C8F5',
							offerid: 'Fl4bBFIzDqgDgfdbl3Iz7wkMwEqvCk7Dem4QOqKiLaRfnG2XRTXkZBGCeU9l51pCQ6oYRngpOZammv33M8UlBB7bUSIa5djXvY70GZ4eiCA%3D'
						},
						{
							sku: 'B08XVW2CRY',
							offerid: 'ThyPZo9DNZme0KO3hzVPl3hIyKGOOeOOy7FbopuBpggLEZNVmnID6ydjpxD%2BWMBfokNnPEpVYP%2F53Xd9uiluKMw0gXfTQ32lEja3t1qIJCg%3D'
						},
						{
							sku: 'B07XKF5RM3',
							offerid: 'JKKrw5OS1YedC5jTo%2FGvbcuRYgn8qLIJxUbUt0kI9rZpTzuTXL6qb%2F%2FoSJRZSdfBZPTuVDXqFpm3LXq07BTykrfA%2FRnnACVGu9%2BPGEL47Ss%3D'
						},
						{
							sku: 'B085M66LH1',
							offerid: 'zVuUCxm1ksIrQPv9%2F2J84huOCpfoQhx0C9ovmYdVbAflOl6s4Le7KG5uJlYrJswubYn5JOob%2BlpM4PT2LWF8dEzBP06D8GQ2QmL8Dcofb2k%3D'
						}
					]
					break;
				case 'co.uk':
					items_arr = [{
							sku: 'B07ZZW7QCM',
							offerid: '0ZIDycTrALJp0wSYazi%2Bhnr4Kqaz7HSeaWTErqQDWd4rxyvGmcM1eMXUsqicmoHgKHomQTAD9cVDxrJF8O7D3BpKvz0GUu6Wl3r7Snwmonc%3D'
						},
						{
							sku: 'B084DWCZXZ',
							offerid: 'gUI232c46rRWo9W4SUbv1JeHsNyM6gi3fG5AU8ByR0iW3kCHiNAmz9TXQvph%2Bf3dUwfL5tdO%2F8zYbjwRH2zUcWbgnP9vKGHIz1b0H3E575w%3D'
						},
						{
							sku: 'B07PJV3JPR',
							offerid: 'pMK2F4sRFUzHv5TDRv9tWfsgk9tSCV74chyCbGwu5Y9Yv%2FRipG5VK4A3cb7eV4veN8h56LBkt7%2Bi%2FkqwkOAqWOCj%2BoAmK8ljzh8%2BfmTz00E%3D'
						},
						{
							sku: 'B084J4R4GY',
							offerid: 'Z%2B7H%2FWDBebslv5s%2BZrfsKGcSbMxiDPmTNu9hEDs81CyMz8KmNHUqOpe9dZrGWSKSCKzPNK%2FLg1wRZEbjIIKIn0io2otMef09IhaJLonww3c%3D'
						}
					]
					break;
				case 'it':
					items_arr = [{
							sku: 'B07PHPXHQS',
							offerid: 'qJTznhhNp0sTtVDVrv6jiDfAF%2B6xcpsjgHMpXvcYz%2BU9HBUGeNCOAkQppf5mKD20boXwj3gQt%2Bp8QYHDmb6c%2FJUWTicfqe7XD9P%2FaUhYE9E8xBdMXsO0%2BKNHbV00ojoc'
						},
						{
							sku: 'B084DWG2VQ',
							offerid: 'SPwezhCQ%2BxiIF0aBA0VclJvK1AUiciPwZYEogrWSxCe1%2FqSg5dkLFZqYfG1YxKOkKnjeYdaZh2xCHlJAaN7IOFfp%2F1G%2BSmRZhK0fKSIdjbZi9%2F1L3ymVUeQ3RwrAWro5'
						},
						{
							sku: 'B084J4KZ8J',
							offerid: 'PUN4Rfu8vRygszyTwFI1NCa8LR%2FSeFwsp88KET2TOCywNx0HkWQjmwclMyaw4K0s5T%2B5cllNDMbR2Z%2FAYjG5sym9Q61OvktB9kR7%2FKsw7txbZ7%2FLj0k0GejpL5oG2g5W'
						},
						{
							sku: 'B085M6N2XM',
							offerid: 'c4EbhhaCDff7cEPHkYCJpMIq5mbzckT6GOxtkAk9PfCEqN6dxQMki14jaXrAp57Unt6Sl%2Fpcuid7IMY8bhYgmEC4CKlhBZUoDDOlKy50jTI2%2BVQRBx27yKe6hKwh1RMD'
						}
					]
					break;
				case 'com':
					items_arr = [{
							sku: 'B07XJ8C8F5',
							offerid: 'EoHqkRo2K7EIwK8eCqZmpNtaBg0kxBhIn9%2FVeVNH1u9H%2FEkUBl6C21%2BjnUYvdqEFfxN2tpW%2B7k%2Bj8RORUdZLh%2BaqICpgP0srL6Z%2FIpB2bYYs%2FqfF2tgUOodEVyxkl0WJWeojFGRbWumJ2y1ff1M25Q%3D%3D'
						},
						{
							sku: 'B07CXG6C9W',
							offerid: '9NUTBKB174fm383%2F0j4uSJuw0nLSfcrtU8wWwoyBofk9opgutHn%2BMOO1emIATS%2FMq2UlPCtYrF8H1lK8wibyOKzMi81mO9TKaj5nNAprMVIq2F6XlLPGjMb4yeO%2BQ1t%2BQBeF5ramwVTxbaEFaoa2eg%3D%3D'
						},
						{
							sku: 'B07XKF5RM3',
							offerid: 'hJXwW9X2qaMQWpkSigdv1N17mp%2FUq0S6HZCZuY3J7t8wJw9G8xVGmDy2qCQY9pBOTMv51zIjvzGK18Nd5d945ACm3plbDlUX%2BoceHacz2rjOM%2F0eVd0IURdMejlgTx9O50iqfoineZMFPTPeV1MHcA%3D%3D'
						},
						{
							sku: 'B085M66LH1',
							offerid: 'R4yNla%2FL9ua1UUTqZJGzKnY8lTrMzn9DXtF2%2FN73RuCS3AD2S%2BmSYNuvkXvVp3VtdSmBgAgTZaI2vjmLmCgDi4JFND%2BhCLU6agwof3SnTjBa6LLNnAicv%2BuVRCBsKEngXJppX6u5LGLD7%2FSAlTHZ8w%3D%3D'
						}
					]
					break;
				case 'co.jp':
					items_arr = [{
							sku: 'B000IGXNR8',
							offerid: 'J%2F0LJ0%2F47tqUi%2Fn9AmK3aeQDMgaENTylBkBzSJrdXsJoEKh4KF2Nzru2GkAOUI2EwMa81ovtuO6HxsvZ9l8DHiOphcJ8WVbY'
						},
						{
							sku: 'B001BALMAA',
							offerid: '8XifbdMkuvC3tER6NnoN3auEMh21C9K%2Bnk7tTgRp8ZR0WEzKFxFQQTXuNENqxGrqtdaD19xCruIyAEwGUxWN7FuU1cp%2F%2FvlaHh8h71aL3mi2oqav%2FGfzwIRuuM0YtlaaxFi6CZJvRH8%3D'
						},
						{
							sku: 'B000IGTOMG',
							offerid: 'd3duHdHKzUBe5nZP%2B2ucTXlEZJcZPg8OmlwUZSDyaStmYfRRcoB1kagxFmhIEWHvb79dU86JSidJo2Rt8dNcXKBiBwh%2FAhLe'
						},
						{
							sku: 'B0017OR1QE',
							offerid: 'N09zKUd2SjZY6xHiGMLF9%2BXQRqEMDxQuCSgeXQl27pbeGW2aSsxNCiTaVnbMPoxy2%2FiApM0V8DQNEySQHu1%2BCHCBd4%2FhynNyBhyMuDR%2BiBw%3D'
						}
					]
					break;
			}

			item = items_arr[Math.floor(Math.random() * items_arr.length)]

			try {
				if (proxy !== '') {
					await client.changeProxy(proxy);
				}

				client.request({
					"url": `https://www.amazon.${profile.domain}/gp/your-account/order-history?ref_=nav_cart`,
					"headers": headers,
					"body": null,
					"method": "GET",
				});
			} catch (error) {
				console.log(err);
				console.log("Got error at cart grab")

			}

			try {
				await client.request({
					"url": `https://www.amazon.${profile.domain}/cpe/yourpayments/settings/manageoneclick?_encoding=UTF8&ref_=aw_ya_hp_oneclick_aui`,
					"headers": headers,
					"body": null,
					"method": "GET",
				});
			} catch (error) {
				console.log("Got error at one click")
			}

			atcEndpoints = [
				`https://www.amazon.${profile.domain}/checkout/turbo-initiate?ref_=dp_start-bbf_1_glance_buyNow_2-1&referrer=detail&pipelineType=turbo&clientId=retailwebsite&weblab=RCX_CHECKOUT_TURBO_DESKTOP_PRIME_87783&temporaryAddToCart=1`,
				`https://www.amazon.${profile.domain}/checkout/turbo-initiate?ref_=pd_bap_m_rp_bn_2_buyNow_3-1&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&devicestring-override=Browser-SmartPhone&pageSessionId=${profile.sid}&temporaryAddToCart=1`,
				`https://www.amazon.${profile.domain}/checkout/turbo-initiate?ref_=pd_bap_d_rp_bn_1_buyNow_7-3&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&pageSessionId=${profile.sid}&temporaryAddToCart=1`,
				`https://www.amazon.${profile.domain}/checkout/turbo-initiate?ref_=pd_bap_m_rp_bn_1_buyNow_6-3&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&devicestring-override=App-SmartPhone&pageSessionId=${profile.sid}&temporaryAddToCart=1&discoveredAsins.0=${item.sku}`
			]
			let atcEndpoint = atcEndpoints[Math.floor(Math.random() * atcEndpoints.length)]
			console.log(proxy)
			try {
				var response = await client.request({
					url: atcEndpoint,
					body: `isAsync=1&addressID=${profile.addressID}&asin.1=${item.sku}&offerListing.1=${item.offerid}&quantity.1=1`,
					headers: headers,
					method: "POST"
				});

				$ = cheerio.load(response.body);
				if ($('.a-color-price').text().length > 1) {
					return 'success'
				} else {
					console.log('Turbo Failed on Sku ' + item.sku)
					fs.writeFile('test.html', response.body, function () {})
					if (response.statusCode == 204) {
						front_logger(profile.email + ' NEEDS PAYMENT INFO RE-ADDED', 'warning')
						return 'failed-payment'
					}

					return 'failed'
				}
			} catch (error) {
				console.log("Got error at bottom")
				console.log(error)
				if (error.indexOf("407") !== -1 || error.indexOf("connection attempt") !== -1) {
					return 'proxy-error'
				}
				if (typeof error.message !== 'undefined') {
					if (error.message.indexOf('403') !== -1) {
						front_logger(profile.email + ' Proxy appears to be banned', 'warning')
					} else if ((error.message.indexOf('ENOTFOUND') !== -1) || error.message.indexOf('getaddrinfo') !== -1) {
						front_logger(profile.email + ' Proxy is not working, must be offline, or entered incorrect', 'warning')
					} else {
						if (error.message.indexOf("socket hang") !== -1) {
							return 'proxy-error'
						}
						front_logger(profile.email + ' Error: ' + error.message, 'warning')
					}
				} else {
					console.log(error);
				}
				return 'failed'
			}
		}

		async function testRequestBuyBox(profile, headers, proxy) {
			var items_arr = []
			switch (profile.domain) {
				case 'ca':
					items_arr = [{
							sku: 'B07XJ8C8F5',
							offerid: 'Fl4bBFIzDqgDgfdbl3Iz7wkMwEqvCk7Dem4QOqKiLaRfnG2XRTXkZBGCeU9l51pCQ6oYRngpOZammv33M8UlBB7bUSIa5djXvY70GZ4eiCA%3D'
						},
						{
							sku: 'B08XVW2CRY',
							offerid: 'ThyPZo9DNZme0KO3hzVPl3hIyKGOOeOOy7FbopuBpggLEZNVmnID6ydjpxD%2BWMBfokNnPEpVYP%2F53Xd9uiluKMw0gXfTQ32lEja3t1qIJCg%3D'
						},
						{
							sku: 'B07XKF5RM3',
							offerid: 'JKKrw5OS1YedC5jTo%2FGvbcuRYgn8qLIJxUbUt0kI9rZpTzuTXL6qb%2F%2FoSJRZSdfBZPTuVDXqFpm3LXq07BTykrfA%2FRnnACVGu9%2BPGEL47Ss%3D'
						},
						{
							sku: 'B085M66LH1',
							offerid: 'zVuUCxm1ksIrQPv9%2F2J84huOCpfoQhx0C9ovmYdVbAflOl6s4Le7KG5uJlYrJswubYn5JOob%2BlpM4PT2LWF8dEzBP06D8GQ2QmL8Dcofb2k%3D'
						}
					]
					break;
				case 'co.uk':
					items_arr = [{
							sku: 'B07ZZW7QCM',
							offerid: '0ZIDycTrALJp0wSYazi%2Bhnr4Kqaz7HSeaWTErqQDWd4rxyvGmcM1eMXUsqicmoHgKHomQTAD9cVDxrJF8O7D3BpKvz0GUu6Wl3r7Snwmonc%3D'
						},
						{
							sku: 'B084DWCZXZ',
							offerid: 'gUI232c46rRWo9W4SUbv1JeHsNyM6gi3fG5AU8ByR0iW3kCHiNAmz9TXQvph%2Bf3dUwfL5tdO%2F8zYbjwRH2zUcWbgnP9vKGHIz1b0H3E575w%3D'
						},
						{
							sku: 'B07PJV3JPR',
							offerid: 'pMK2F4sRFUzHv5TDRv9tWfsgk9tSCV74chyCbGwu5Y9Yv%2FRipG5VK4A3cb7eV4veN8h56LBkt7%2Bi%2FkqwkOAqWOCj%2BoAmK8ljzh8%2BfmTz00E%3D'
						},
						{
							sku: 'B084J4R4GY',
							offerid: 'Z%2B7H%2FWDBebslv5s%2BZrfsKGcSbMxiDPmTNu9hEDs81CyMz8KmNHUqOpe9dZrGWSKSCKzPNK%2FLg1wRZEbjIIKIn0io2otMef09IhaJLonww3c%3D'
						}
					]
					break;
				case 'it':
					items_arr = [{
							sku: 'B07PHPXHQS',
							offerid: 'qJTznhhNp0sTtVDVrv6jiDfAF%2B6xcpsjgHMpXvcYz%2BU9HBUGeNCOAkQppf5mKD20boXwj3gQt%2Bp8QYHDmb6c%2FJUWTicfqe7XD9P%2FaUhYE9E8xBdMXsO0%2BKNHbV00ojoc'
						},
						{
							sku: 'B084DWG2VQ',
							offerid: 'SPwezhCQ%2BxiIF0aBA0VclJvK1AUiciPwZYEogrWSxCe1%2FqSg5dkLFZqYfG1YxKOkKnjeYdaZh2xCHlJAaN7IOFfp%2F1G%2BSmRZhK0fKSIdjbZi9%2F1L3ymVUeQ3RwrAWro5'
						},
						{
							sku: 'B084J4KZ8J',
							offerid: 'PUN4Rfu8vRygszyTwFI1NCa8LR%2FSeFwsp88KET2TOCywNx0HkWQjmwclMyaw4K0s5T%2B5cllNDMbR2Z%2FAYjG5sym9Q61OvktB9kR7%2FKsw7txbZ7%2FLj0k0GejpL5oG2g5W'
						},
						{
							sku: 'B085M6N2XM',
							offerid: 'c4EbhhaCDff7cEPHkYCJpMIq5mbzckT6GOxtkAk9PfCEqN6dxQMki14jaXrAp57Unt6Sl%2Fpcuid7IMY8bhYgmEC4CKlhBZUoDDOlKy50jTI2%2BVQRBx27yKe6hKwh1RMD'
						}
					]
					break;
				case 'com':
					items_arr = [{
							sku: 'B07XJ8C8F5',
							offerid: 'EoHqkRo2K7EIwK8eCqZmpNtaBg0kxBhIn9%2FVeVNH1u9H%2FEkUBl6C21%2BjnUYvdqEFfxN2tpW%2B7k%2Bj8RORUdZLh%2BaqICpgP0srL6Z%2FIpB2bYYs%2FqfF2tgUOodEVyxkl0WJWeojFGRbWumJ2y1ff1M25Q%3D%3D'
						},
						{
							sku: 'B07CXG6C9W',
							offerid: '9NUTBKB174fm383%2F0j4uSJuw0nLSfcrtU8wWwoyBofk9opgutHn%2BMOO1emIATS%2FMq2UlPCtYrF8H1lK8wibyOKzMi81mO9TKaj5nNAprMVIq2F6XlLPGjMb4yeO%2BQ1t%2BQBeF5ramwVTxbaEFaoa2eg%3D%3D'
						},
						{
							sku: 'B07XKF5RM3',
							offerid: 'hJXwW9X2qaMQWpkSigdv1N17mp%2FUq0S6HZCZuY3J7t8wJw9G8xVGmDy2qCQY9pBOTMv51zIjvzGK18Nd5d945ACm3plbDlUX%2BoceHacz2rjOM%2F0eVd0IURdMejlgTx9O50iqfoineZMFPTPeV1MHcA%3D%3D'
						},
						{
							sku: 'B085M66LH1',
							offerid: 'R4yNla%2FL9ua1UUTqZJGzKnY8lTrMzn9DXtF2%2FN73RuCS3AD2S%2BmSYNuvkXvVp3VtdSmBgAgTZaI2vjmLmCgDi4JFND%2BhCLU6agwof3SnTjBa6LLNnAicv%2BuVRCBsKEngXJppX6u5LGLD7%2FSAlTHZ8w%3D%3D'
						}
					]
					break;
				case 'co.jp':
					items_arr = [{
							sku: 'B000IGXNR8',
							offerid: 'J%2F0LJ0%2F47tqUi%2Fn9AmK3aeQDMgaENTylBkBzSJrdXsJoEKh4KF2Nzru2GkAOUI2EwMa81ovtuO6HxsvZ9l8DHiOphcJ8WVbY'
						},
						{
							sku: 'B001BALMAA',
							offerid: '8XifbdMkuvC3tER6NnoN3auEMh21C9K%2Bnk7tTgRp8ZR0WEzKFxFQQTXuNENqxGrqtdaD19xCruIyAEwGUxWN7FuU1cp%2F%2FvlaHh8h71aL3mi2oqav%2FGfzwIRuuM0YtlaaxFi6CZJvRH8%3D'
						},
						{
							sku: 'B000IGTOMG',
							offerid: 'd3duHdHKzUBe5nZP%2B2ucTXlEZJcZPg8OmlwUZSDyaStmYfRRcoB1kagxFmhIEWHvb79dU86JSidJo2Rt8dNcXKBiBwh%2FAhLe'
						},
						{
							sku: 'B0017OR1QE',
							offerid: 'N09zKUd2SjZY6xHiGMLF9%2BXQRqEMDxQuCSgeXQl27pbeGW2aSsxNCiTaVnbMPoxy2%2FiApM0V8DQNEySQHu1%2BCHCBd4%2FhynNyBhyMuDR%2BiBw%3D'
						}
					]
					break;
			}

			item = items_arr[Math.floor(Math.random() * items_arr.length)]
			try {
				if (proxy !== '') {
					await client.changeProxy(proxy);
				}
				try {
					await client.request({
						"url": `https://www.amazon.${profile.domain}/gp/buy/prime/handler.html/ref=prime_pdp_nt_fi?redirectPath=%2Fgp%2Fprime%2Fpip%2Fproceed.html&ie=UTF8&action.checkoutInterstitialDecline.x=120&eventCode=105`,
						"headers": headers,
						"body": null,
						"method": "GET",
					});
				} catch (error) {
					console.log(error);
				}

				var response = await client.request({
					'url': `https://www.amazon.${profile.domain}/gp/checkoutportal/enter-checkout.html/ref=dp_mw_buy_now`,
					"headers": headers,
					"body": `asin=${item.sku}&sessionID=${profile.sid}&offeringID=${item.offerid}&buyNow=1&quantity=1&usePrimeHandler=0`,
					"method": "POST"
				});
				console.log('Response Status: ' + response.statusCode + ' Sku: ' + item.sku)
				if (response.statusCode == 204 || response.body.includes("elect a payment")) {
					front_logger(profile.email + ' NEEDS PAYMENT INFO RE-ADDED', 'warning')
					return 'failed-payment'

				}
				if (response.body.toLowerCase().indexOf('place your order') !== -1 || response.body.toLowerCase().indexOf('place order') !== -1) {
					//front_logger(profile.email + ' READY TO COOK! (any previous messages can be ignored)', 'good')
					// fs.writeFile('test.html', response.body, function () {})
					return 'success'
				} else if (response.body.indexOf('Use this payment') !== -1) {
					front_logger(profile.email + ' NEEDS PAYMENT INFO RE-ADDED', 'warning')
					return 'failed-payment'

				} else {
					console.log('Buybox Failed on Sku ' + item.sku)
					if (response.body.indexOf('captcha') !== -1) {
						front_logger(profile.email + ' IP Might be flagged (captcha)', 'warning')
					}
					return 'failed'
				}
			} catch (error) {
				if (typeof error.message !== 'undefined') {
					if (error.message.indexOf('403') !== -1) {
						front_logger(profile.email + ' Proxy appears to be banned', 'warning')
					} else if ((error.message.indexOf('ENOTFOUND') !== -1) || error.message.indexOf('getaddrinfo') !== -1) {
						front_logger(profile.email + ' Proxy is not working, must be offline, or entered incorrect', 'warning')
					} else {
						if (error.message.indexOf("socket hang") !== -1) {
							return 'proxy-error'
						}
						front_logger(profile.email + ' Error: ' + error.message, 'warning')
					}
				} else {
					console.log(error);
				}
				return 'failed'
			}
		}

		var testResult = 'failed';
		var testResult2 = 'failed';

		var i = 0
		try {
			var cartResult = await clearCart(profile, client);
			if (cartResult.status == 'proxy-error') {
				front_logger(`Profile ${profile.email} Test failed due to bad proxy: ${profile.proxy}`, "error")
				if (!isAll) {
					let dialog_options = {
						title: 'Proxy ERROR',
						message: `Your proxy connection was refused`,
						detail: `Your proxy is either offline, or your computer has not been authenticated to use it.`
					};
					dialog.showMessageBox(dialog_options);
				}
				return "failed"
			}
		} catch (error) {
			console.log(error)
		}
		for (i = 0; i < 11; i++) {
			console.log('Sending Test Request: ' + i)

			if (i < 7 && profile.type.toLowerCase().indexOf('business') == -1 && testResult != 'success') {
				headers = getNewHeaders(headers);

				testResult = await testRequest(profile, headers, proxy)
				if (testResult == 'proxy-error' && !isAll) {
					let dialog_options = {
						title: 'Proxy ERROR',
						message: `Your proxy connection was refused`,
						detail: `Your proxy is either offline, or your computer has not been authenticated to use it.`
					};
					dialog.showMessageBox(dialog_options);
					return
				}
			} else {
				testResult2 = await testRequestBuyBox(profile, headers, proxy);
				if (testResult2 === 'success') {
					break;
				}
			}
		}
		clearCart(profile, client);
		if (testResult == 'success' && testResult2 === 'failed') {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Pass`,
				detail: `${profile.email} | STATUS: PERFECT`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			return 'success'
		} else if (testResult === 'failed' && testResult2 === 'success' && profile.type.toLowerCase().indexOf('business') !== -1) {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Pass`,
				detail: `${profile.email} | STATUS: PERFECT - Business or Teen accounts may not perform as well as regular accounts.`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			return 'success'
		} else if (testResult === 'failed' && testResult2 === 'success') {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Pass`,
				detail: `${profile.email} | STATUS: PERFECT`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			return 'success'
		} else if ((testResult === 'success' && testResult2 === 'success')) {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Pass`,
				detail: `${profile.email} | STATUS: PERFECT`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			return 'success'
		} else if (testResult === 'failed' && testResult2 === 'failed') {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Failure`,
				detail: `${profile.email} | STATUS: BAD - YOUR ACCOUNT IS PROBABLY LOGGED OUT OR YOUR PROXY IS OFFLINE! Check our guide or ask in support. PLEASE MAKE SURE DEFAULT ADDRESS AND PAYMENT ARE SET`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			front_logger(profile.email + ' To see how to fix your profile, please check out our guide', 'error')
			front_logger('https://guide.novabots.org', 'link')
			return 'failed'
		} else if (testResult === 'failed-payment' || testResult2 === 'failed-payment') {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Failure`,
				detail: `${profile.email} | STATUS: BAD - YOUR ACCOUNT NEEDS its payment info re-added, remove the existing card and re-add it`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			front_logger(profile.email + ' To see how to fix your profile, please check out our guide', 'error')
			front_logger('https://guide.novabots.org', 'link')
			return 'failed'
		} else {
			let dialog_options = {
				title: 'Amazon Profile Test',
				message: `Profile Test Failure`,
				detail: `${profile.email} | STATUS: BAD - YOUR ACCOUNT NEEDS its payment info re-added, remove the existing card and re-add it`
			};
			if (!isAll)
				dialog.showMessageBox(dialog_options);
			front_logger(profile.email + ' To see how to fix your profile, please check out our guide', 'error')
			front_logger('https://guide.novabots.org', 'link')
			return 'failed'
		}

	} catch (err) {
		console.log(err)
		let dialog_options = {
			title: 'Amazon Profile Test',
			message: `Profile Test Failure`,
			detail: `FAILURE: ${profile.email} is unable to checkout. Please check the in-bot console in the bottom left`
		};
		if (!isAll)
			dialog.showMessageBox(dialog_options);
		front_logger(profile.email + 'Error: ' + err.message, 'warning')
		front_logger(profile.email + ' To See how to fix your profile, please make sure your logged in and your proxies are online', 'error')
		return 'failed'
	}
}

ipcMain.handle('profile-test', async function (e, profile) {
	profile = JSON.parse(profile);
	var response;
	switch (profile.module) {
		case "amazonca":
		case "amazonjp":
		case "amazonit":
		case "amazonuk":
		case "Amazon":
			response = await amazonTesterMain(profile).then(function (result) {
				return result
			})
			break;
		case "Walmart":
			response = await walmartTesterMain(profile).then(function (result) {
				return result
			})
			break;
	}
	console.log(response);
	return {
		status: response
	}
})

ipcMain.handle('test-Amazon-Group', async function (e, profilesArr) {
	try {
		profilesArr = JSON.parse(profilesArr)
		console.log('Testing All Profiles')
		// console.log(profilesArr)
		perfectProfiles = []
		goodProfiles = []
		okProfiles = []
		badProfiles = []
		async function testProfile(profile, isAll) {
			// console.log(profilesArr[i])
			try {
				var response;
				if (profile.cookieString.length > 20) {
					switch (profile.module) {
						case "amazonca":
						case "amazonjp":
						case "amazonit":
						case "amazonuk":
						case "Amazon":
							response = await amazonTesterMain(profile, isAll)
							break;
						case "Walmart":
							response = await walmartTesterMain(profile, isAll)
							break;
					}
				} else {
					response = 'bad'
				}

				switch (response) {
					case 'success':
					case 'perfect':

						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Perfect");`).then(function (response) {}).catch(function (err) {});
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', '#00ffc4');`).catch(function (err) {});

						front_logger((profile.email + " Tested Perfect"), "good")
						perfectProfiles.push(profile.email)
						break;
					case 'good':
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Good");`).then(function (response) {}).catch(function (err) {});
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', '#00ffc4');`).catch(function (err) {});
						front_logger((profile.email + " Tested Good"), "good")

						goodProfiles.push(profile.email)
						break;
					case 'ok':
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Ok");`).then(function (response) {}).catch(function (err) {});
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', '#00ffc4');`).catch(function (err) {});
						front_logger((profile.email + " Tested Ok"), "good")

						okProfiles.push(profile.email)
						break;
					case 'failed':
					case 'failed-payment':
					case 'bad':
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Bad");`).then(function (response) {}).catch(function (err) {});
						mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', 'red');`).catch(function (err) {});
						front_logger((profile.email + " Tested Bad"), "error")

						badProfiles.push(profile.email)
						break;
				}
			} catch (error) {
				console.log(error)
				mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Bad");`).then(function (response) {}).catch(function (err) {});
				mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', 'red');`).catch(function (err) {});
				front_logger((profile.email + " Tested Bad"), "error")

				badProfiles.push(profile.email)
			}
		}
		for (let i = 0; i < profilesArr.length; i++) {
			if (i < profilesArr.length - 5) {
				testProfile(profilesArr[i], true);
				await timer(500);
			} else {
				await testProfile(profilesArr[i], true);
			}
		}
		sendAmazonGroupTestWebhook(perfectProfiles, goodProfiles, okProfiles, badProfiles, global_settings.discord_webhook)


		//mainWindow.webContents.executeJavaScript(`$('#test-profiles').text("Test All");`).catch(function (err) {});
		mainWindow.webContents.executeJavaScript(`$('#test-profiles').css('color', 'white');`).catch(function (err) {});
	} catch (error) {
		console.log(error)
	}
})

ipcMain.handle('enter-raffle', async function (e, message) {
	message = JSON.parse(message)
	let sku = message.sku
	let site = message.site
	let domain = "com"
	switch (site) {
		case "amazonca":
			domain = "ca"
			break;
		case "amazonjp":
			domain = "co.jp"
			break;
		case "amazonuk":
			domain = "co.uk"
			break;
		case "amazonit":
			domain = "it"
			break;
	}
	if (site.includes("amazon")) {
		site = "amazon"
	} else if (site == "Walmart") {
		site = "walmart"
	}
	let profiles = await getProfiles()

	//loop thru all profiles and enter raffle if they were visible
	for (let profile of profiles) {
		if (message.visibleProfiles.includes(profile.id)) {
			enterRaffle(profile, sku, site, domain)
			await timer(200)
		}
	}
})

async function enterRaffle(profile, sku, site, domain) {
	try {
		let cookieString = profile.cookieString;
		let jar = new CookieJar();
		let client = await createClient(convertProxy(profile.proxy));
		let res = await client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.${site}.${domain}/dp/${sku}`,
			"headers": getNewHeaders([
				["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
				["accept-language", "en-US,en;q=0.9"],
				["device-memory", "8"],
				["sec-ch-device-memory", "8"],
				["sec-ch-dpr", "1"],
				["sec-ch-ua", `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`],
				["sec-ch-ua-mobile", "?0"],
				["sec-fetch-dest", "document"],
				["sec-fetch-mode", "navigate"],
				["sec-fetch-site", "none"],
				["sec-fetch-user", "?1"],
				["upgrade-insecure-requests", "1"],
				["user-agent", `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.0.0 Safari/537.36`],
				["viewport-width", "1920"],
				["Accept-Encoding", "gzip, deflate, br"],
				["referer", `https://www.amazon.${domain}/gp/cart/view.html?ref_=nav_cart`],
				["cookie", cookieString]
			]),
			"body": null,
			"method": "GET",
			jar: jar,
		});
		// console.log(res.body);
		if (!res.body.includes("Request invitation")) {
			mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Raffle already entered");`).then(function (response) {}).catch(function (err) {});
			mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', '#00ffc4');`).catch(function (err) {});
			console.log(`${profile.email} | Invite already requested | ${sku}`);
			front_logger(`${profile.email} | Invite already requested | ${sku}`, "error")
			return;
		}
		let csrfToken = getHtmlValue(res.body, "hdp-ib-csrf-token");
		let url = "https://" + getHtmlValue(res.body, "hdp-ib-ajax-endpoint");

		if (getHtmlValue(res.body, "hdp-ib-signedIn") != "true" || csrfToken == "") {
			console.log(`${profile.email} | Not signed in`);
			front_logger(`${profile.email} | Not signed in`, "error")
			return
		}

		await client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: url,
			"headers": getNewHeaders([
				["Accept", `*/*`],
				["Access-Control-Request-Method", "POST"],
				["Access-Control-Request-Headers", "accept,content-type,x-api-csrf-token"],
				["Sec-Fetch-Dest", "empty"],
				["Sec-Fetch-Mode", "cors"],
				["Sec-Fetch-Site", "same-site"],
				["User-Agent", `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.0.0 Safari/537.36`],
				["Origin", `https://www.amazon.${domain}`],
				["Referer", `https://www.amazon.${domain}/`],
				["Accept-Encoding", "gzip, deflate, br"],
				["Accept-Language", "en-US,en;q=0.9"],
			]),
			"body": null,
			"method": "OPTIONS",
			jar: jar,
		});
		let res3 = await client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: url,
			"headers": getNewHeaders([
				["Accept", "application/vnd.com.amazon.api+json; type=\"aapi.highdemandproductcontracts.request-invite/v1\""],
				["x-api-csrf-token", csrfToken],
				["Accept-Language", "en-US"],
				["sec-ch-ua-mobile", "?0"],
				["sec-ch-ua", `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`],
				["sec-ch-ua-platform", `"Windows"`],
				["Origin", `https://www.amazon.${domain}`],
				["Sec-Fetch-Dest", "empty"],
				["Sec-Fetch-Mode", "cors"],
				["Sec-Fetch-Site", "same-site"],
				["User-Agent", `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.0.0 Safari/537.36`],
				["Content-Type", `application/vnd.com.amazon.api+json; type="aapi.highdemandproductcontracts.request-invite.request/v1"`],
				["Referer", `https://www.amazon.${domain}/`],
				["Accept-Encoding", "gzip, deflate, br"],
				["cookie", cookieString],
			]),
			"body": "{}",
			"method": "POST",
			jar: jar,
		});
		// console.log(res3.body);
		if (res3.statusCode == 200) {
			mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Raffle entered");`).then(function (response) {}).catch(function (err) {});
			mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', '#00ffc4');`).catch(function (err) {});
			console.log(`${profile.email} | Raffle Entered | ${sku}`);
			front_logger(`${profile.email} | Raffle Entered | ${sku}`, "success");
		} else {
			mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").text("Raffle FAILED");`).then(function (response) {}).catch(function (err) {});
			mainWindow.webContents.executeJavaScript(`$("#profile-${profile.id} > li > div.user-inner > div > p.account-status > span.second-label").css('color', '#ff8585');`).catch(function (err) {});
			console.log(`${profile.email} | Raffle FAILED | ${sku}`);
			front_logger(`${profile.email} | Raffle FAILED | ${sku}`, "error");
		}
		// fs.writeFileSync("api.html", res3.body);
	} catch (error) {
		console.log(error);
	}
}

ipcMain.handle('settings-update', function (e) {
	getSettings()
})

ipcMain.handle('sku-request-good', async function (e, sku, site, private, name, maxPrice) {

	console.log(sku)
	console.log(site)
	console.log(name)
	if (!private) {
		res = await axios.post(
			`${API_BASE_URL}/request-item`,
			`severity=${"high"}&email=${authInfo.email|| ''}&key=${authInfo.key|| ''}&ip=${authInfo.ip|| ''}&sku=${sku}&site=${site}`, {});
		if (res.data == "Success") {
			let dialog_options = {
				title: 'Request item',
				message: `Requested Sku ${sku}`,
				detail: `Our team will review the item shortly and consider adding it to ${site}`
			};
			dialog.showMessageBox(dialog_options);
		} else if (res.data == "Duplicate") {
			let dialog_options = {
				title: 'Bad Request',
				message: `Duplicate item`,
				detail: `We already monitor this u silly boi`
			};
			dialog.showMessageBox(dialog_options);
		} else if (res.data === "Rejected/Pending") {
			let dialog_options = {
				title: 'Failed Request',
				message: `Request for item failed`,
				detail: `This item is already pending approval or has been previously rejected.`
			};
			dialog.showMessageBox(dialog_options);
		} else {
			let dialog_options = {
				title: 'Failed Request',
				message: `Request for item failed`,
				detail: `Could not request this sku, please verify it's legit. And try again in a bit`
			};
			dialog.showMessageBox(dialog_options);
		}
	} else {
		res = await axios.post(
			`${API_BASE_URL}/request-item`,
			`severity=${"high"}&email=${authInfo.email|| ''}&key=${authInfo.key|| ''}&ip=${authInfo.ip|| ''}&sku=${sku + " Is private"}&site=${site}`, {});
		if (res.data == "Success") {
			let dialog_options = {
				title: 'Add item',
				message: `Added Sku ${sku}`,
				detail: `Private sku added to ${site} it will now appear when creating tasks`
			};
			dialog.showMessageBox(dialog_options);
			return mainWindow.webContents.executeJavaScript(`document.addCustomSku(${JSON.stringify(sku)},${JSON.stringify(name)},${JSON.stringify(site)},${JSON.stringify(maxPrice)});`).then(function (response) {
				
			}).catch(function (err) {
				console.log(err)
			});
		} else if (res.data == "Duplicate") {
			let dialog_options = {
				title: 'Cant Add',
				message: `Duplicate item`,
				detail: `We already monitor this u silly boi`
			};
			dialog.showMessageBox(dialog_options);
		} else if (res.data === "Rejected/Pending") {
			let dialog_options = {
				title: 'Add item',
				message: `Added Sku ${sku}`,
				detail: `Private sku added to ${site} it will now appear when creating tasks`
			};
			dialog.showMessageBox(dialog_options);
			return mainWindow.webContents.executeJavaScript(`document.addCustomSku(${JSON.stringify(sku)},${JSON.stringify(name)},${JSON.stringify(site)},${JSON.stringify(maxPrice)});`).then(function (response) {
				
			}).catch(function (err) {
				console.log(err)
			});
		} else {
			let dialog_options = {
				title: 'Failed Add',
				message: `Add item failed`,
				detail: `Could not request this sku, please verify it's legit. And try again in a bit`
			};
			dialog.showMessageBox(dialog_options);
		}
	}
})

ipcMain.handle('sku-request-bad', function (e, private) {
	if (!private) {
		let dialog_options = {
			title: 'Failed Request',
			message: `Requested Bad Sku`,
			detail: `Could not request this sku, please verify it's legit.`
		};
		dialog.showMessageBox(dialog_options);
	} else {
		let dialog_options = {
			title: 'Failed Add',
			message: `Added Bad Sku`,
			detail: `Could not add this sku, please verify it's legit.`
		};
		dialog.showMessageBox(dialog_options);
	}

})

async function removeOrder(data) {
	await axios.request({
		url: `${API_BASE_URL}/api/removeanalytic`,
		data: `email=${storedauthinfo.email}&id=${data.id}&acc=${data.acc}`,
		method: 'POST'
	}).catch(function (err) {
		console.log(err)
	})
	mainWindow.webContents.executeJavaScript(`document.menuItems[3].fetchData();`).catch(function (err) {});
}

async function cancelOrderProcess(profile, data) {
	ans = await choice({
		title: 'Order Cancellation',
		message: `Do you want to cancel this order on Amazon account: ${profile.email}? This action CANNOT be undone.`
	});
	if (!ans) return;
	try {

		if (profile.proxy === 'local' || profile.proxy === '' || profile.proxy.toLowerCase() == 'local ip') {
			proxy = null;
		} else if (profile.proxy.indexOf('http') == -1) {
			SplitProxy = profile.proxy.split(':');
			if (SplitProxy.length == 4) {
				proxy = {
					protocol: 'http',
					host: SplitProxy[0],
					port: SplitProxy[1],
					auth: {
						username: SplitProxy[2],
						password: SplitProxy[3]
					}
				}
			} else {
				proxy = {
					protocol: 'http',
					host: SplitProxy[0],
					port: SplitProxy[1]
				}
			}
		} else {
			SplitProxy = profile.proxy.split('://');
			SplitProxy = SplitProxy[1].split('@');
			proxy = {
				protocol: 'http',
				host: SplitProxy[1].split(':')[0],
				port: SplitProxy[1].split(':')[1],
				auth: {
					username: SplitProxy[0].split(':')[0],
					password: SplitProxy[0].split(':')[1]
				}
			}
		}
		var client = await createClient();
		if (proxy != null) {
			await client.changeProxy(proxy);
		}
		var res = await client.request({
			'url': `https://www.amazon.com/gp/css/order/edit-order.html?orderID=${data.orderid}&useCase=cancel&ref=ppx_pt2_mob_b_cancel_detail`,
			headers: [
				["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
				["accept-language", "en-US,en;q=0.9"],
				["cache-control", "max-age=0"],
				["downlink", "10"],
				["ect", "4g"],
				["rtt", "50"],
				["sec-fetch-dest", "document"],
				["sec-fetch-mode", "navigate"],
				["sec-fetch-site", "none"],
				["sec-fetch-user", "?1"],
				["upgrade-insecure-requests", "1"],
				["user-agent", profile.user_agent.string],
				["cookie", profile.cookieString]
			],
			body: null,
			method: 'GET'
		})
		$ = cheerio.load(res.body);
		var cancelid = $('#item-list > div > ul > span > li > span > div > div').attr('data-a-input-name').substr(14);
		var asin = $(`input[name="cancel.${cancelid}.asin"]`).attr('value');
		var quantity = $(`input[name="cq.originalQuantity.${cancelid}"]`).attr('value');
		//get info to make next request, headers, data, url, token/cancelid
		res = await client.request({
			'url': `https://www.amazon.com/gp/css/order/edit-order.html?orderID=${data.orderid}&useCase=cancel&ref=ppx_pt2_mob_b_cancel_detail`,
			headers: [
				["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
				["accept-language", "en-US,en;q=0.9"],
				["cache-control", "max-age=0"],
				["content-type", "application/x-www-form-urlencoded"],
				["downlink", "10"],
				["ect", "4g"],
				["rtt", "50"],
				["sec-fetch-dest", "document"],
				["sec-fetch-mode", "navigate"],
				["sec-fetch-site", "same-origin"],
				["sec-fetch-user", "?1"],
				["upgrade-insecure-requests", "1"],
				["user-agent", profile.user_agent.string],
				["cookie", profile.cookieString],
				["referer", `https://www.amazon.com/gp/css/order/edit-order.html`]
			],
			body: `app-nav-type=none&cq.originalQuantity.${cancelid}=${quantity}&cq.cancelItem.${cancelid}=&cancel.${cancelid}.asin=${asin}&orderID=${data.orderid}&lastView=selectChangeQuantity&cq.actionRequired=cq&cancel.reason=`,
			method: 'POST'
		})
		if (res.body.indexOf('Your order has been cancelled successfully.') == -1) {
			dialog.showErrorBox(`Possible error cancelling order #${data.orderid} on ${data.acc}.`);
		}
	} catch (err) {
		console.log(err)
		dialog.showErrorBox(`Error cancelling order #${data.orderid} on ${data.acc}.`);
	}
}

ipcMain.handle('cancel-order', async function (e, data) {
	data = JSON.parse(data);
	//confirm analytic removal
	hasOrderId = data.orderid && data.orderid != "undefined"
	ans = await choice({
		title: 'Confirmation',
		message: `Are you sure you want to remove ${hasOrderId ? "order " + data.orderid : "this order"} from the database? This action CANNOT be undone.`
	});
	if (!ans) return;
	removeOrder(data);
	//check if data.acc exists in localstorage
	mainWindow.webContents.executeJavaScript(`localStorage.getItem('profile-items')`).then(function (profiles) {
		JSON.parse(profiles).forEach(function (tempprofile) {
			if (!data.orderid || data.orderid == 'undefined') return;
			if (tempprofile.email == data.acc && data.orderid.match(/-/g).length == 2 && tempprofile.module.includes('mazon')) {
				cancelOrderProcess(tempprofile, data)
				return;
			}
		})
	})
})

ipcMain.handle('fetch-checkouts', async function (e, novaEmail) {
	res = await axios.request({
		url: `${API_BASE_URL}/api/getcheckoutdata`,
		data: `email=${novaEmail}&time=${timeNovaOpened}`,
		method: 'POST'
	})
	return res.data;
})

ipcMain.handle('test-proxy-site-select', async function (e) {
	try {
		let dialog_options = {
			title: 'Nova asks...',
			message: "Select Site",
			detail: "Pick a site to test your proxies on",
			buttons: [
				"Cancel",
				"Amazon US",
				"Walmart US",
				"Amazon CA",
				"Amazon UK",
				"Amazon JP",
				"Amazon IT",
			]
		};
		async function gatherInfo() {
			var query = await dialog.showMessageBox(dialog_options);
			console.log(query.response)
			switch (query.response) {
				case 0:
					console.log("Canceling Test")
					return "Cancel"
				case 1:
					console.log("Chose: " + "Amazon US")
					return "Amazon US"
					break;
				case 2:
					console.log("Chose: " + "Walmart US")
					return "Walmart US"
					break;
				case 3:
					console.log("Chose: " + "Amazon CA")
					return "Amazon CA"
					break;
				case 4:
					console.log("Chose: " + "Amazon UK")
					return "Amazon UK"
					break;
				case 5:
					console.log("Chose: " + "Amazon JP")
					return "Amazon JP"
					break;
				case 6:
					console.log("Chose: " + "Amazon IT")
					return "Amazon IT"
					break;
			}
		}
		return gatherInfo();
	} catch (error) {
		console.log(error)
	}
})

ipcMain.handle('test-proxy', async function (e, proxy, site) {
	//console.log(site)
	try {
		axios.interceptors.request.use(x => {
			// to avoid overwriting if another interceptor
			// already defined the same object (meta)
			x.meta = x.meta || {}
			x.meta.requestStartedAt = new Date().getTime();
			return x;
		})

		axios.interceptors.response.use(x => {
			x.responseTime = new Date().getTime() - x.config.meta.requestStartedAt;
			return x;
		})


		proxy = JSON.parse(proxy)
		let proxy_found = proxy.split(":").length - 1; // Counts the instances of ":" in the string
		if (proxy_found === 1) { // If there's only 1 ":" then nothingn has to be done
			let split_proxy_ip = proxy.split(":") // Split the string by ":" and we then index this new array to reformat the proxy
			proxy = {
				protocol: 'http',
				host: split_proxy_ip[0],
				port: split_proxy_ip[1]
			}
		} else if (proxy_found === 3) { // If there's 3 ":" then it's a user:pass proxy and we need to reformat it
			let split_proxy_ip = proxy.split(":") // Split the string by ":" and we then index this new array to reformat the proxy
			proxy = {
				protocol: 'http',
				host: split_proxy_ip[0],
				port: split_proxy_ip[1],
				auth: {
					username: split_proxy_ip[2],
					password: split_proxy_ip[3]
				}
			}

		}
		switch (site) {
			case "Amazon US":
				res = await axios.request({
					"url": 'https://images-na.ssl-images-amazon.com/images/G/01/gno/sprites/nav-sprite-global-1x-hm-dsk-reorg._CB405937547_.png',
					"timeout": 8000,
					"data": null,
					"method": 'GET',
					"proxy": proxy,
				})
				break;
			case "Walmart US":
				res = await axios.request({
					"url": 'https://i5.walmartimages.com/dfw/63fd9f59-b3e1/7a569e53-f29a-4c3d-bfaf-6f7a158bfadd/v1/walmartLogo.svg',
					"timeout": 8000,
					"data": null,
					"method": 'GET',
					"proxy": proxy,
				})
				break;
			case "Amazon CA":
				res = await axios.request({
					"url": 'https://www.amazon.ca/ref=nav_logo',
					"timeout": 8000,
					"data": null,
					"method": 'GET',
					"proxy": proxy,
				})
				break;
			case "Amazon UK":
				res = await axios.request({
					"url": 'https://www.amazon.co.uk/ref=nav_logo',
					"timeout": 8000,
					"data": null,
					"method": 'GET',
					"proxy": proxy,
				})
				break;
			case "Amazon JP":
				res = await axios.request({
					"url": 'https://www.amazon.co.jp/-/en/ref=nav_logo',
					"timeout": 8000,
					"data": null,
					"method": 'GET',
					"proxy": proxy,
				})
				break;
			case "Amazon IT":
				res = await axios.request({
					"url": 'https://www.amazon.it/ref=nav_logo',
					"timeout": 8000,
					"data": null,
					"method": 'GET',
					"proxy": proxy,
				})
				break;
		}


		return res.responseTime
	} catch (error) {
		console.log(error.message)
		return 'error'
	}
})

ipcMain.handle('get-network', function () {
	try {

		// this will handle deleting a task in the back end return true if success, false if fail.
		if (networkStatus) {
			if (monitor_ailve == false || needs_update == true) {
				monitor_ailve = true
				needs_update = false
				mainWindow.webContents.executeJavaScript(`localStorage.getItem('profile-items')`).then(function (profile) {
					JSON.parse(profile).forEach(sendProfileCookies)
					//console.log('Recieved Network Update From Cloud')
				})
			}
		}
		return networkStatus
	} catch (error) {

	}
})


// Keep a global reference of the window object, if you don't, the window will
// be closed automatically when the JavaScript object is garbage collected.
let mainWindow;


// handle window events 

ipcMain.handle('delete-task', function (e, taskid) {
	// this will handle deleting a task in the back end return true if success, false if fail.
	//console.log('handling task deletion for ' + taskid)
	return {
		success: true,
		message: 'successfully deleted task.'
	};
})

var clusterStarted = false

ipcMain.handle('stopCluster', function (e) {
	try {
		stopCluster();
		clusterStarted = false;
	} catch (err) {
		console.log(err)
	}
});

ipcMain.handle('siteLogin', async function (e, profile) {
	profile = JSON.parse(profile)
	console.log('Handling login for ' + profile.email)

	var isVisible = profile.visibleLogin;
	if ((!clusterStarted && isVisible) || !profile.module.toLowerCase().includes("amazon")) {
		try {
			console.log(isVisible)
			await startCluster(isVisible)
			clusterStarted = true
		} catch (error) {
			console.log(error)
		}
	} else {
		await timer(3000)
	}
	let response;
	switch (profile.module) {
		case 'amazonca':
		case 'amazonuk':
		case 'amazonjp':
		case 'amazonit':
		case 'Amazon':
			try {
				response = await amazonLogin(profile, isVisible)
			} catch (error) {
				console.log(error)
				if (error.indexOf("Proxy Authentication Required") !== -1 || error.indexOf("No connection could be made") !== -1) {
					console.log("Dead proxy")
					return {
						status: "bad-proxy"
					}
				}
			}
			break;
		case 'Bestbuy':
			response = await bestbuyLogin(profile, isVisible)
			break;
		case 'Walmart':
			response = await walmartLogin(profile, isVisible)
			break;
	}
	return response
})

ipcMain.handle('generateAccount', function (e, profile) {
	// this will handle deleting a task in the back end return true if success, false if fail.
	async function authenticateGeneration() {
		let response;
		switch (profile.module) {
			case 'Amazon':
				response = await generateAmazonAccount(profile)

				break;
			case 'Bestbuy':
				response = await generateBestbuyAccount(profile)
				break;
			case 'Walmart':
				response = await generateWalmartAccount(profile)
				break;
		}
		return response
	}
	console.log('handing login')
	return authenticateGeneration();
})

ipcMain.handle('profileBrowser', function (e, profile) {
	// this will handle deleting a task in the back end return true if success, false if fail.
	profile = JSON.parse(profile)
	async function authenticateBrowser() {
		let response;
		switch (profile.module) {
			case 'amazonca':
			case 'amazonuk':
			case 'amazonjp':
			case 'amazonit':
			case 'Amazon':

				try {
					response = await amazonBrowser(profile)
				} catch (error) {
					//console.log(error.message)
					if (error.message.indexOf("ERR_PROXY") !== -1) {
						console.log("Dead proxy")
						return {
							status: "bad-proxy"
						}
					}
				}
				break;
			case 'Bestbuy':
				response = await bestbuyBrowser(profile)
				break;
			case 'Walmart':
				response = await walmartBrowser(profile)
				break;
		}
		return response
	}
	console.log('handing login')
	return authenticateBrowser();
})

ipcMain.handle('test-webhook', function (e, webhook) {
	test_webhook = JSON.parse(webhook)
	console.log('Sending Webhook ' + test_webhook)
	async function authenticateWebhook() {
		let webhook_result = await sendTestSuccessWebhook(test_webhook)
		return webhook_result
	}
	return authenticateWebhook();
})

ipcMain.handle('deactivate-nova', function (e, args) {
	async function deactivateNovaKey() {
		let result = await unbindKey();
		return result
	}

	return deactivateNovaKey();
})

//use this to handle stopping tasks, the app will call this when the stop button is pressed
//return object with boolean success and status message;
ipcMain.handle('stop-task', async function (e, task) {

	var task_object = await pool.exec('JSONparse', [task])

	mainWindow.webContents.executeJavaScript(`$("#row-${ task_object.id }").css('color', '#ffffff');`).then(function (response) {
		//console.log(response)
	}).catch(function (err) {
		//console.log(err)
	});
	mainWindow.webContents.executeJavaScript(`$("#row-${ task_object.id } .task-status").css('color', '');`).then(function (response) {
		//console.log(response)
	}).catch(function (err) {
		//console.log(err)
	});
	if (task_object.site == "Walmart") {
		WMTaskProcess.send({
			type: 'stop-task',
			task: task_object
		})
	} else {
		TaskProcess.send({
			type: 'stop-task',
			task: task_object
		})
	}
	// stopTask(task_object);
	// the task was successfully stopped
	return {
		success: true,
		message: 'successfully stopped task.'
	};
	// the task was not successfully stopped
	// return {success:false, message:'there was a problem stopping the task'}
});

ipcMain.handle('delete-all-tasks', function () {
	TaskProcess.send({
		type: 'delete-all-tasks'
	})
	WMTaskProcess.send({
		type: 'delete-all-tasks'
	})
});

ipcMain.handle('updater-module', function (e, task) {

})

//use this to handle starting tasks, the app will call this when the start button is pressed
//return object with boolean success and status message;
ipcMain.handle('start-task', async function (e, task) {
	setTimeout(async function () {
		task_object = JSON.parse(task)
		if (task_object.site == "Walmart") {
			WMTaskProcess.send({
				type: 'start-task',
				task: task
			})
		} else {
			TaskProcess.send({
				type: 'start-task',
				task: task
			})

		}
		return {
			success: true,
			response: 'successfully started task.'
		};
	}, 0);
})

ipcMain.handle('start-all', function (e, taskQueue, currnetSiteQueue) {
	setTimeout(function () {
		console.log('Main Starting all tasks')
		if (currnetSiteQueue == "Walmart") {
			WMTaskProcess.send({
				type: 'start-all-tasks',
				tasks: taskQueue
			})
		} else {
			TaskProcess.send({
				type: 'start-all-tasks',
				tasks: taskQueue
			})
		}

	}, 0);
})

ipcMain.handle('started-all', function (e) {
	setTimeout(function () {
		TaskProcess.send({
			type: 'started-all-tasks'
		})
		WMTaskProcess.send({
			type: 'started-all-tasks'
		})
	}, 0);
})

ipcMain.handle('get-items', async function (e, items) {
	res = await axios.request({
		"url": `${API_BASE_URL}/api/getitems3`,
		"headers": {
			"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
			"accept-language": "en-US,en;q=0.9",
			"upgrade-insecure-requests": "1"
		},
		"referrerPolicy": "strict-origin-when-cross-origin",
		"data": null,
		"method": "GET",
		"mode": "cors"
	});
	return res.data;
})

ipcMain.handle('close-application', function (e) {
	try {
		WMTaskProcess.kill('SIGINT')
		TaskProcess.kill('SIGINT')
		mainWindow.close();
		stopCluster()
	} catch (error) {}
	app.quit();
})

ipcMain.handle('maximize-application', function (e) {
	if (mainWindow.isMaximized()) {
		mainWindow.restore()
	} else {
		mainWindow.maximize();
	}
})

ipcMain.handle('minimize-application', function (e) {
	mainWindow.minimize();
});

async function reconnectionAuthentication() {
	let authinfo = authInformation;
	let responseData = await authenticateKeyCall(authinfo);
	let parseResponse;
	try {
		parseResponse = JSON.parse(responseData)
	} catch (err) {
		dialog.showErrorBox("Nova Encountered an Error: ", "It appears that our servers are down. Please be patient and try again in a few minutes.");
		console.log(err + ' :authentication key found, but unable to authenticate.')

	}
	authInfo = authinfo;
	//mobileSocketAuth(authinfo.email, authinfo.key, hwid)
	console.log('Connecting to cloud')
	return parseResponse;
};

ipcMain.handle('authentication-key-found', async function (e, authinfo) {

	authInformation = authinfo;
	let responseData = await authenticateKeyCall(authinfo);
	let parseResponse;
	try {
		parseResponse = JSON.parse(responseData)
	} catch (err) {
		dialog.showErrorBox("Nova Encountered an Error: ", "It appears that our servers are down. Please be patient and try again in a few minutes.");
		console.log(err + ' :authentication key found, but unable to authenticate.')
		setTimeout(app.quit(0), 3000)
		//app.exit(0)
	}
	authInfo = authinfo;
	//mobileSocketAuth(authinfo.email, authinfo.key, hwid)
	console.log('Connecting to cloud')
	return parseResponse;
})

async function initializeCheckoutSound() {
	mainWindow.webContents.executeJavaScript(`localStorage.getItem('user-settings')`).then(function (value) {
		user_settings = JSON.parse(value);
		if (typeof user_settings.checkout_sound !== 'undefined' && user_settings.checkout_sound !== '') {
			mainWindow.webContents.executeJavaScript(`
      $('#checkout-sound source').attr('src',decodeURIComponent('${user_settings.checkout_sound}'));
      `).then(function (res) {

			}).catch(function (err) {

			})
		}
	}).catch(function (err) {
		//console.log(err)
	})
}
var global_settings = {}
async function getSettings() {
	mainWindow.webContents.executeJavaScript(`localStorage.getItem('user-settings')`).then(function (value) {
		global_settings = JSON.parse(value)

		global_settings.authinfo = user_auth
		bot_version = applicationVersion.split(' ')
		bot_version = bot_version[0]
		console.log('Bot version = ' + bot_version)
		global_settings.version = bot_version
		//console.log(global_settings)
		try {
			TaskProcess.send({
				type: 'settings-update',
				settings: global_settings
			})
			WMTaskProcess.send({
				type: 'settings-update',
				settings: global_settings
			})
		} catch (error) {
			console.log(error)
		}
	}).catch(function (err) {
		//console.log(err)
	})
}

async function discordRPC() {
	mainWindow.webContents.executeJavaScript(`localStorage.getItem('user-settings')`).then(function (value) {
		user_settings = JSON.parse(value);
		if (user_settings.discordrpc != false) {
			const client = require('discord-rich-presence')('937082043433631814');
			console.log(client._events)
			ver = `Version: ${applicationVersion.split(' ')[0]}`
			client.updatePresence({
				state: 'Eating Granola 🤯',
				details: `${ver}`,
				startTimestamp: Date.now(),
				largeImageKey: 'robot-hands',
				smallImageKey: 'nova_2',
				instance: true,
			});
			if (typeof user_settings.discordrpc === 'undefined') {
				user_settings.discordrpc = true;
				user_settings = JSON.stringify(user_settings)
				mainWindow.webContents.executeJavaScript(`localStorage.setItem('user-settings', '${user_settings}')`).then(function (res) {}).catch(function (err) {
					console.log(err)
				})
			}
		}
	}).catch(function (err) {
		//console.log(err)
	})
}
ipcMain.handle('user-authenticated', function (e, auth) {
	console.log('AUTHAUTHAUTH')
	if (auth) {
		authInfo = auth
		process.env.email = authInfo.email;
		process.env.key = authInfo.key;
	}
	// sentry.setUser();
	mobileSocketAuth(authInfo.email, authInfo.key, hwid)
	async function cloudConnector(authInfo) {
		//console.log(authinfo)
		mainSocket = await cloudConnect(authInfo);
		retrieveAuth(authInfo);
		storedauthinfo = authInfo;
		timeNovaOpened = Date.now();
	}
	if (environment != "DEV") {
		processCheck(authInfo);
		proxyCheck();
	}

	var blacklistedKeys = [];
	var blacklistedEmails = [];
	if (blacklistedKeys.includes(authInfo.key) || blacklistedEmails.includes(authInfo.email)) {
		//localStorage.removeItem('authentication');
		axios.post(
			`${API_BASE_URL}/helloworld`,
			`severity=${"high"}&email=${authInfo.email|| ''}&key=${authInfo.key|| ''}&ip=${authInfo.ip|| ''}&version=${authInfo.version || ''}&violation=blacklisted}`, {

			});
		app.quit();
	}

	setInterval(function () {
		if (environment != "DEV")
			processCheck(authInfo);
	}, 300000);

	cloudConnector(authInfo)

	discordRPC();
	initializeCheckoutSound();
});

ipcMain.handle('nova-message', function (e, data) {
	let message = JSON.parse(data)
	let dialog_options = {
		title: 'NOVA',
		message: message.title,
		detail: message.body,
		buttons: [
			"I understand"
		]
	};
	dialog.showMessageBox(dialog_options);
})

function choice(question) {
	let dialog_options = {
		title: 'Nova asks...',
		message: question.title,
		detail: question.message,
		buttons: question.buttons || [
			"No",
			"Yes"
		]
	};
	async function gatherInfo() {
		var query = await dialog.showMessageBox(dialog_options);
		if (query.response === 1) {
			return true;
		} else {
			return false
		}
	}
	return gatherInfo();
}

ipcMain.handle('nova-choice', function (e, data) {
	let question = JSON.parse(data);
	return choice(question);
})

ipcMain.handle('login-request', function (e, credentials) {
	let dialog_options = {
		title: 'Activate a key?',
		message: 'You have one or more available keys.',
		detail: 'Your key will remain bound to your computer until you deactivate it.',
		buttons: [
			"No",
			"Yes"
		]
	};

	async function gatherInfo() {
		let responseData = await authenticateUser(credentials);
		var parseResponse
		var err = false
		try {
			parseResponse = JSON.parse(responseData);
		} catch (error) {
			err = true
		}
		if (err || !parseResponse) {
			return {
				authenticated: false,
				key: null,
				message: 'Incorrect credentials or no key subscriptions found! Warning: Repeated unsuccessful attempts might get your account and ip permanently banned.'
			}
		}
		if (parseResponse.authenticated && parseResponse.haskeys) {
			var query = await dialog.showMessageBox(dialog_options);
			if (query.response === 1) {
				var bindKey = await bindKeyToComputer(parseResponse, credentials.username);
				let parsedKey = JSON.parse(bindKey);
				if (parsedKey.authenticated === true) {
					authInformation = parsedKey;
					return parsedKey;
				} else {
					return {
						authenticated: false,
						key: null,
						message: parsedKey.message
					}
				}
			} else {
				return {
					authenticated: false,
					key: null,
					message: 'You decided not to activate a key.'
				}
			}
		} else if (parseResponse.authenticated && !parseResponse.haskeys) {
			let obj = {
				authenticated: false,
				key: null,
				message: 'Your key is currently bound to another computer, you can reset it on NovaAuth.com by clicking on the key icon.'
			}
			return obj;
		}
		return {
			authenticated: false,
			key: null,
			message: 'Your account credentials were either incorrect or not found. Warning: Repeated unsuccessful attempts might get your account and ip permanently banned.'
		}
	}
	return gatherInfo();
});

ipcMain.handle('error-login', function (e, message) {
	dialog.showErrorBox("Nova Encountered an Error: ", message);
})
ipcMain.handle('front-logger', function (e, message, status) {
	front_logger(message, status);
})

ipcMain.handle('save-application-settings', function (e, args) {
	try {
		fs.writeFileSync(home + '/Documents/nova_settings.txt', args, 'utf-8');
	} catch (e) {
		front_logger('failed to save settings to documents folder');
		return e
	}
});

ipcMain.handle('load-application-settings', function (e) {
	let settings = fs.readFile(home + '/Documents/nova_settings.txt', 'utf8', function (err, data) {
		if (err) {
			return console.log(err);
		}
		return data;
	});
	return settings;
});

ipcMain.handle('check-item-sku', function (e, url) {
	item = JSON.parse(url);
	checkSku(function (item, results) {
		e.sender.send('response-from-invoke', results)
	})
})

ipcMain.handle('reload-application', function (e) {
	app.relaunch();
	app.exit();
});

exports.removeLoading = function () {
	mainWindow.webContents.executeJavaScript(`document.imReady()`).then(function (response) {
		console.log('Loading Complete')
		//startCluster()
	}).catch(function (err) {
		console.log(err)
	});
}



async function executeJavaScript(javascript) {
	mainWindow.webContents.executeJavaScript(javascript);
}

module.exports.executeJs = executeJavaScript;
module.exports.authInfo = authInfo

function updateTaskStatus(taskid, status, row) {
	if (row) {
		switch (row) {
			case "status":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").text("${ status }"); $("#status-${ taskid }").css('color', 'white');`).then(function (response) {}).catch(function (err) {});
				mainWindow.webContents.executeJavaScript(`document.updateAdvancedTasksStatus(${ taskid },'${status}'')`).then(function (response) {}).catch(function (err) {});
				break;
			case "price":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid } .current_price").text("${ status }"); $("#status-${ taskid }").css('color', 'white');`).then(function (response) {}).catch(function (err) {});
				break;
			default:
				console.log('no row match for updating')
		}
	} else {
		mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").text("${ status }");`).then(function (response) {}).catch(function (err) {});
		mainWindow.webContents.executeJavaScript(`document.updateAdvancedTasksStatus(${ taskid },'${status}')`).then(function (response) {}).catch(function (err) {});
		switch (status) {
			case "Idle":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', 'white'); $("#status-${ taskid }").css('color', 'white');`).then(function (response) {}).catch(function (err) {});

				break;
			case "Checkout Success":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#4effac'); $("#status-${ taskid }").css('color', '#4effac');`).then(function (response) {
					//console.log(response)
				}).catch(function (err) {});
				mainWindow.webContents.executeJavaScript(`document.updateTasksStatus(${ taskid },'Success')`).then(function (response) {}).catch(function (err) {});

				break;
			case "Monitoring Cloud 🛒":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#6eeeff'); $("#status-${ taskid }").css('color', '#6eeeff');`).then(function (response) {}).catch(function (err) {});
				mainWindow.webContents.executeJavaScript(`document.updateTasksStatus(${ taskid },'Carted')`).then(function (response) {}).catch(function (err) {});

				break;
			case "Monitoring Cloud":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', ''); $("#status-${ taskid }").css('color', '#6eeeff');`).then(function (response) {}).catch(function (err) {});
				break;
			case "Attempting ATC":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#ffbc59');`).then(function (response) {}).catch(function (err) {});
				break;
			case "Checkout Failed":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#ff36ff');`).then(function (response) {}).catch(function (err) {});
				break;
			case "Item OOS":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#ff8585');`).then(function (response) {}).catch(function (err) {});
				break;
			case "Carted":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#9cffca');`).then(function (response) {}).catch(function (err) {});
				mainWindow.webContents.executeJavaScript(`document.updateTasksStatus(${ taskid },'Carted')`).then(function (response) {}).catch(function (err) {});
				break;
			case "Placing Order":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#9cffca');`).then(function (response) {}).catch(function (err) {});
				break;
			case "Queue Passed":
				mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#9cffca');`).then(function (response) {}).catch(function (err) {});
				break;
		}
		if (status.indexOf('Queue Time') == 0) {
			mainWindow.webContents.executeJavaScript(`$("#status-${ taskid }").css('color', '#ffbc59');`).then(function (response) {}).catch(function (err) {});
		}
	}
}

function updateProfileStatus(profileid, status) {
	mainWindow.webContents.executeJavaScript(`$('#profile-${profileid} .account-status .second-label').text('${status}')`).then(function (response) {
		//console.log(response)
	}).catch(function (err) {
		//console.log(err)
	});
}

function playCheckoutSound(taskID) {
	mainWindow.webContents.executeJavaScript(`
  document.playCheckoutSound();
  `).then(function (response) {}).catch(function (err) {});
	let NOTIFICATION_TITLE = 'Basic Notification';
	let NOTIFICATION_BODY = 'Congratulations! You Copped!'
	if (taskID) {
		NOTIFICATION_BODY += ` Task: ${taskID}`;
	}
	showNotification(NOTIFICATION_TITLE, NOTIFICATION_BODY);
}


function showNotification(title, body) {
	new Notification({
		title: title,
		body: body
	}).show()
}

ipcMain.on('online-status-changed', async function (event, status) {
	await authenticateKeyCall(authInfo);
})

ipcMain.on('quit-application', function () {
	app.quit();
})


ipcMain.handle('selectCheckoutSound', function () {
	let dir;
	dialog.showOpenDialog(mainWindow, {
		properties: ['openFile'],
		filters: [{
			name: 'Audio',
			extensions: ['mp3', 'wav']
		}, {
			name: 'All Files',
			extensions: ['*']
		}]
	}).then(function (result) {
		dir = escape(result.filePaths[0]);
		if (!result.canceled) {
			dir = decodeURI(dir.replace(/%5C/g, "%5C%5C"))
			dir = dir.replace(/%3A/g, ":")
			mainWindow.webContents.executeJavaScript(`console.log('${dir}'); $("#checkout-sound-setting").val('${dir}'); $('#checkout-sound source').attr('src','${dir}')`).then(function (response) {
				//console.log(response)
			}).catch(function (err) {
				//console.log(err)
			}).then(
				mainWindow.webContents.executeJavaScript(`${playCheckoutSound()}`)
			).catch(function (err) {
				//console.log(err)
			});
		}
	}).catch(function (err) {
		console.log(err)
	})

});

function parseProfileFile(line) {
	if (line.length != 0) {
		let random = Math.floor(Math.random() * 6) + 1;
		let profile;
		let user_agent = {}
		line = line.split(',');
		let email = line[0];
		let password = line[1];
		let proxy = line[2];
		let module = line[3];
		let cookieString = decodeURIComponent(line[4]);
		let cookiesObject = decodeURIComponent(line[5]);
		let addressID = line[6];
		let first_name = line[7];
		let last_name = line[8];
		let shipping_email = line[9];
		let phone = line[10];
		let street = line[11];
		let unit = line[12];
		let city = line[13];
		let state = line[14];
		let zip = line[15];
		let card_type = line[16];
		let card_number = line[17];
		let card_exp_mm = line[18];
		let card_exp_yy = line[19];
		let card_security = line[20];
		let sid = '';
		if (module.includes('mazon') && cookieString.length > 10) {
			sid = cookieString.match(/session-id=([0-9-]+)/ || [])[1];
		}
		if (cookiesObject.length > 10) {
			cookiesObject = JSON.parse(cookiesObject);
		}
		user_agent.type = "Mobile";
		if (module.toLowerCase() == 'walmart') {
			user_agent.string = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.5005.63 Safari/537.36`;
		} else {
			user_agent.string = new UserAgent({
				deviceCategory: 'mobile'
			}).toString();
		}
		profile = {
			index: '',
			id: '',
			module: module,
			user_agent: user_agent,
			email: email,
			password: password,
			proxy: proxy,
			generate: false,
			image: '../Assets/img/profiles/Profile ' + random + ".svg",
			active: false,
			cookies_saved: 'Logged In',
			cookies_used_successfully: false,
			cookiesObject: cookiesObject,
			sid: sid,
			addressID: addressID,
			cookieString: cookieString,
			type: 'Normal',
			domain: 'com'
		}
		switch (module) {
			case 'Walmart':
				profile.first_name = first_name;
				profile.last_name = last_name;
				profile.shipping_email = shipping_email;
				profile.phone = phone;
				profile.street = street;
				profile.unit = unit;
				profile.city = city;
				profile.state = state;
				profile.zip = zip;
				profile.card_type = card_type;
				profile.card_number = card_number;
				profile.card_exp_mm = card_exp_mm;
				profile.card_exp_yy = card_exp_yy;
				profile.card_expiration = card_exp_mm + card_exp_yy;
				profile.card_security = card_security;
				break;
			case 'amazonca':
				profile.domain = 'ca';
				break;
			case 'amazonuk':
				profile.domain = 'co.uk';
				break;
			case 'amazonjp':
				profile.domain = 'co.jp';
				break;
			case 'amazonit':
				profile.domain = 'it';
				break;
		}
		return profile;
	}
}

ipcMain.handle('importProfiles', function () {
	let cancelled = true;
	let response = [];
	async function gatherInfo() {
		let dir = await dialog.showOpenDialog(mainWindow, {
			properties: ['openFile'],
			filters: [{
				name: 'csv',
				extensions: ['csv']
			}]
		}).then(function (result) {
			let results;
			results = escape(result.filePaths[0]);
			if (!result.canceled) {
				cancelled = false;
				results = decodeURI(results.replace(/%5C/g, "%5C%5C"));
				results = results.replace(/%3A/g, ":");
			};
			return results;
		}).catch(function (err) {
			console.log(err)
		});
		if (!cancelled) {
			response = await parseProfiles(dir);
			return response;
		}
	}
	return gatherInfo();
});

ipcMain.handle('exportProfiles', async function (e, profiles) {
	let cancelled = true;
	profiles = JSON.parse(profiles);
	let dir = await dialog.showSaveDialog(mainWindow, {
		filters: [{
			name: 'csv',
			extensions: ['csv']
		}]
	}).then(function (result) {
		let results;
		results = escape(result.filePath);
		if (!result.canceled) {
			cancelled = false;
			results = decodeURI(results.replace(/%5C/g, "%5C%5C"));
			results = results.replace(/%3A/g, ":");
		};
		return results;
	}).catch(function (err) {
		console.log(err)
	});
	if (!cancelled) {
		try {
			let exportProfilesData = `Account Email,Password,Proxy,Site,Cookies,Cookies2,Address ID,First Name,Last Name,Shipping Email,Phone #,Address 1,Address 2,City,State,Zip,Card Type,Card Number,Card Month,Card Year,CVV`;
			profiles.forEach(profile => {
				switch (profile.module) {
					case 'amazonca':
					case 'amazonuk':
					case 'amazonjp':
					case 'amazonit':
					case 'Amazon':
						exportProfilesData += `\r\n${profile.email},${profile.password},${profile.proxy},${profile.module},${encodeURIComponent(profile.cookieString)},${encodeURIComponent(JSON.stringify(profile.cookiesObject))},${profile.addressID}`;
						break;
					case 'Walmart':
						exportProfilesData += `\r\n${profile.email},${profile.password},${profile.proxy},${profile.module},${encodeURIComponent(profile.cookieString)},${encodeURIComponent(JSON.stringify(profile.cookiesObject))},,${profile.first_name},${profile.last_name},${profile.shipping_email},${profile.phone},${profile.street},${profile.unit},${profile.city},${profile.state},${profile.zip},${profile.card_type},${profile.card_number},${profile.card_exp_mm},${profile.card_exp_yy},${profile.card_security}`;
						break;
				}
			})
			if (fs.existsSync(dir)) {
				fs.unlinkSync(dir);
			}
			fs.writeFile(dir, exportProfilesData, {
				encoding: 'utf-8'
			}, function () {});
		} catch (err) {
			console.log(err)
		}
	}
});

function parseProfiles(dir) {
	return new Promise(function (resolve, reject) {
		fs.readFile(dir, 'utf8', function (err, data) {
			let res = [];
			var dataArray = data.split(/\r\n|\r|\n/);
			if (dataArray[0] == `Account Email,Password,Proxy,Site,Cookies,Cookies2,Address ID,First Name,Last Name,Shipping Email,Phone #,Address 1,Address 2,City,State,Zip,Card Type,Card Number,Card Month,Card Year,CVV`) {
				dataArray.splice(0, 1);
				for (i in dataArray) {
					let profile = parseProfileFile(dataArray[i]);
					res.push(profile);
				}
				resolve(res)
			} else {
				reject('error')
				console.log(dataArray[0])
				console.log('Incorrect Format');
			}
		})
	})
}

async function checkCert(error, authinfo) {
	try {
		if (error && error.includes('Unknown certificate')) {
			await helloWord(authinfo, "cer" + "tificate " + "violation")
		}
	} catch (error) {

	}
}
async function authenticateKeyCall(authinfo) {
	if (authClient == null) {
		await initAuthClient();
	}
	let options = {
		'method': 'POST',
		'url': serverUrl + '/authenticate-key-6d4605cb-9b62-4c497a1a73',
		form: {
			'key': authinfo.key,
			'email': authinfo.email,
			'hwid': hwid
		},
	};
	try {
		var result = await authClient.request(options);
		if (!result || !result.body) {
			return {
				authetic: false
			}
		}
		return result.body
	} catch (error) {
		await checkCert(error, authinfo)
		// console.log(error) // uncomment this if you need to check for a cert auth error
		return {
			authetic: false
		}
	}
}

async function authenticateUser(credentials) {
	if (authClient == null) {
		await initAuthClient();
	}
	let options = {
		'method': 'POST',
		'url': serverUrl + '/desktop-app-login-6d4605cb-9b62-4c497a1a73',
		form: {
			'email': credentials.username,
			'password': credentials.password
		}
	};
	try {
		var result = await authClient.request(options);
		if (result.body && result.statusCode == 200) {
			return result.body
		} else {
			return {
				authenticated: false
			}
		}
	} catch (error) {
		await checkCert(error, {
			email: credentials.username
		})
		return {
			authenticated: false
		}
	}
}

async function bindKeyToComputer(auth_response, email) {
	if (authClient == null) {
		await initAuthClient();
	}
	let options = {
		'method': 'POST',
		'url': serverUrl + auth_response.activate_url,
		form: {
			'hwid': hwid,
			'computerName': computerName,
			'key': auth_response.next_key,
			'apiKey': auth_response.api_key,
			'email': email
		}
	};
	try {
		var result = await authClient.request(options);
		if (!result.body) {
			return {
				authenticated: false
			}
		}
		return result.body;
	} catch (error) {
		await checkCert(error)
	}
	return {
		authenticated: false
	}
}

async function unbindKey() {
	if (authClient == null) {
		await initAuthClient();
	}
	mainWindow.webContents.executeJavaScript(`localStorage.getItem('authentication')`).then(async function (value) {
		auth_response = JSON.parse(value);
		let options = {
			'method': 'POST',
			'url': serverUrl + '/deactivate-client-6de24605wcb-9b22-4c4x9327x1xa73-wcb-9b22-4c4x932',
			form: {
				'hwid': hwid,
				'key': auth_response.key,
				'email': auth_response.email
			}
		};
		try {
			var result = await authClient.request(options);
			if (result.body && result.statusCode == 200) {
				mainWindow.webContents.executeJavaScript(`localStorage.removeItem('authentication')`);
			}
			app.exit(0);
		} catch (error) {
			app.exit(0);
		}
	}).catch(function (e) {
		console.log(e)
	});
}

function front_logger(message, type) {
	if (type) {
		mainWindow.webContents.executeJavaScript(`document.logger("${message}", "${type}")`).then(function (value) {}).catch(function (err) {
			console.log(err);
		});
		novaLogs.push({
			text: message,
			status: type,
			time: getSimpleFormattedTime()
		})
	} else {
		mainWindow.webContents.executeJavaScript(`document.logger("${message}")`).then(function (value) {}).catch(function (err) {
			console.log(err);
		});
		novaLogs.push({
			text: message,
			status: 'grey',
			time: getSimpleFormattedTime()
		})
	}
}



function startTasks() {
	mainWindow.webContents.executeJavaScript(`$("#start_all").click()`).then(function (response) {}).catch(function (err) {
		//console.log(err)
	})
}

function startTasksById(id) {
	mainWindow.webContents.executeJavaScript(`$("#start-${id}").click()`).then(function (response) {}).catch(function (err) {
		//console.log(err)
	})
}

function stopTasks() {
	mainWindow.webContents.executeJavaScript(`$("#stop_all").click()`).then(function (response) {}).catch(function (err) {
		//console.log(err)
	})
}

function stopTasksById(id) {
	mainWindow.webContents.executeJavaScript(`$("#stop-${id}").click()`).then(function (response) {}).catch(function (err) {
		//console.log(err)
	})
}

function deleteTasksById(id) {
	mainWindow.webContents.executeJavaScript(`$("#delete-${id}").click()`).then(function (response) {}).catch(function (err) {
		//console.log(err)
	})
}

let trayMenu = Menu.buildFromTemplate([{
		role: 'hide'
	},
	{
		role: 'unhide'
	},
	{
		role: 'quit'
	},
	{
		label: 'Start All',
		click: startTasks
	},
	{
		label: 'Stop All',
		click: stopTasks
	}
])

function createTray() {
	const icon = nativeImage.createFromPath(path.join(__dirname, 'trayTemplate@2x.png'))
	tray = new Tray(icon);
	tray.setToolTip('Nova - shift+click to close');
	tray.setContextMenu(trayMenu);
}

ipcMain.handle('done-loading', function () {
	try {
		let chromePath = returnChrome()

		TaskProcess.send({
			type: 'chrome-path',
			path: chromePath
		})
		WMTaskProcess.send({
			type: 'chrome-path',
			path: chromePath
		})
	} catch (error) {
		console.log(error)
	}
	console.log('[main] done parsing database items;');


	mainWindow.webContents.executeJavaScript(`document.app_version = '${ applicationVersion }';`).then(function (res) {
		getSettings()
		splashWindow.hide();
		setTimeout(function () {
			mainWindow.show();
		}, 1000)
	}).catch(function (err) {
		console.log(err);
		return false;
	});
	return true;
});

// Create a new BrowserWindow when `app` is ready
function createWindow() {
	createTray();
	let allow_devTools = false;
	if (environment == "DEV") {
		allow_devTools = true;
	}

	splashWindow = new BrowserWindow({
		width: 960,
		height: 576,
		backgroundColor: '#040021',
		frame: false,
		show: false,
		borderless: true,
		minHeight: 800,
		minWidth: 1250,
		webPreferences: {
			nodeIntegration: true,
			experimentalFeatures: true,
			contextIsolation: false,
			nodeIntegrationInWorker: true,
			devTools: allow_devTools
		}
	});

	splashWindow.loadFile('renderer/splash.html');
	mainWindow = new BrowserWindow({
		width: 1920,
		height: 1080,
		show: false,
		backgroundColor: '#040021',
		frame: false,
		minHeight: 800,
		minWidth: 1300,
		webPreferences: {
			nodeIntegration: true,
			experimentalFeatures: true,
			nodeIntegrationInWorker: true,
			contextIsolation: false,
			devTools: allow_devTools
		}
	});
	mainWindow.loadFile('renderer/main.html');

	splashWindow.once('ready-to-show', () => {
		splashWindow.webContents.executeJavaScript(`var elem = document.querySelector('#version_number');
    var html = elem.innerHTML;
    elem.innerHTML = '${ applicationVersion }' `).then(function (res) {
			splashWindow.show();
			splashWindow.center();
			splashWindow.center();
		}).catch(function (err) {
			console.log(err)
		});

	});

	updater(unbindKey);
	// Open DevTools - Remove for PRODUCTION!
	if (environment == "DEV") mainWindow.webContents.openDevTools();

	// Listen for window being closed
	mainWindow.on('closed', function () {
		mainWindow = null
		killProcess()
	});
	front_logger('Nova Rendered');
}

// Electron `app` is ready
app.on('ready', createWindow)
app.commandLine.appendSwitch('force-color-profile', 'srgb');
// Quit when all windows are closed - (Not macOS - Darwin)
app.on('window-all-closed', function () {
	killProcess()
})

// When app icon is clicked and app is running, (macOS) recreate the BrowserWindow
app.on('activate', function () {
	if (mainWindow === null) createWindow()
})

app.on('browser-window-blur', function () {
	globalShortcut.unregister('CommandOrControl+R');
	globalShortcut.unregister('CommandOrControl+Shift+R');
	globalShortcut.unregister('F5');
});

app.on('browser-window-focus', function () {
	globalShortcut.register("CommandOrControl+R", function () {
		console.log("CommandOrControl+R is pressed: Shortcut Disabled");
	});
	globalShortcut.register("CommandOrControl+Shift+R", function () {
		console.log("CommandOrControl+Shift+R is pressed: Shortcut Disabled");
	});
	globalShortcut.register("F5", function () {
		console.log("F5 is pressed: Shortcut Disabled");
	});
});

function killProcess() {
	try {
		pool.terminate()
	} catch (error) {}
	try {
		TaskProcess.kill('SIGINT');
		WMTaskProcess.kill('SIGINT');
	} catch (error) {}
	try {
		if (process.platform !== 'darwin') app.quit();
	} catch (error) {}
}

process.on('SIGINT', function () {
	killProcess()
})
process.on('exit', function () {
	killProcess()
})
process.on('uncaughtException', function (err) {
	console.log('Caught exception: ' + err);
	// sentry.logEx(err);
});

async function getTasks() {
	return mainWindow.webContents.executeJavaScript(`document.returnTasks();`).then(function (response) {
		return JSON.parse(response)
	}).catch(function (err) {});
}


async function getMobileProfiles() {
	profilesToUse = await getProfiles()
	profilesCondensed = []
	profilesToUse.forEach(function (profile) {
		profileToUse = {
			index: profile.index,
			id: profile.id,
			site: profile.module,
			email: profile.email,
			password: profile.password,
			proxy: profile.proxy,
			status: profile.cookies_saved,
			type: profile.type,
		}
		profilesCondensed.push(profileToUse)
	})
	return profilesCondensed
}

async function infoSync(client) {
	activeTasks = await getTasks()
	activeProfiles = await getMobileProfiles()
	proxyLists = await getProxyLists()
	totalTasks = activeTasks.length
	tasksMonitoring = 0
	tasksCarted = 0
	tasksCheckedOut = 0
	tasksIdle = 0
	activeTasks.forEach(task => {
		switch (task.status) {
			case 'idle':
				tasksIdle++
				break;

			case 'Running':
				tasksMonitoring++
				break;

			case 'Carted':
				tasksCarted++
				break;

			case 'Success':
				tasksCheckedOut++
				break;
		}
	})
	console.log('Request for Information recieved from mobile app')
	client.emit('room-request', 'info-sync', {
		profiles: activeProfiles,
		tasks: activeTasks,
		proxies: proxyLists,
		roomId: (authInfo.key + ':' + apiKey),
		logs: novaLogs,
		version: authInfo.version,
		taskSummary: {
			totalTasks: totalTasks,
			tasksMonitoring: tasksMonitoring,
			tasksCarted: tasksCarted,
			tasksCheckedOut: tasksCheckedOut,
			tasksIdle: tasksIdle,
		}
	})
}

var novaLogs = []
var apiKey = ''


async function mobileSocketAuth(email, key, hwid) {
	console.log('Authenticating Mobile socket')
	try {
		try {
			response = await axios.request({
				"url": MOBILE_AUTH_URL,
				"headers": {
					"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
					"accept-language": "en-US,en;q=0.9",
					"sec-ch-ua": "NovaApp1",
					"sec-ch-ua-mobile": "?0",
					"sec-fetch-dest": "document",
					"sec-fetch-mode": "navigate",
					"sec-fetch-site": "same-origin",
					"sec-fetch-user": "?1",
					"upgrade-insecure-requests": "1",
				},
				"referrerPolicy": "no-referrer",
				"data": `email=${email}&key=${key}&hwid=${hwid}`,
				"method": "POST",
				"mode": "cors"
			});
			apiKey = response.data.apiKey
			console.log('Got Mobile Api Key')
			//console.log(apiKey)
		} catch (error) {
			apiKey = 'none'
			console.log('Mobile Auth request failed')
			console.log(error)
		}
		bot_version = applicationVersion.split(' ')
		bot_version = bot_version[0]
		authSocket = await authsocket.connect(authUrl, authInfo.key, apiKey, bot_version);


		console.log('Desktop App connected to room')

		authSocket.on('message', () => console.log('message recieved to front-end'));
		console.log('Client Connected')
		authSocket.on('get-info', () => infoSync(authSocket));
		authSocket.on('get-logs', () => {
			console.log('Sending logs to client')
			authSocket.emit('room-request', 'log-sync', novaLogs)
		});
		authSocket.on('start-all', async () => {
			console.log('Mobile app started all tasks')
			startTasks()
			await timer(2000)
			authSocket.emit('room-request', 'job-complete')
			console.log('Notified App of job completion')
		});
		authSocket.on('stop-all', async () => {
			console.log('Mobile app stopped all tasks')
			stopTasks()
			await timer(2000)
			authSocket.emit('room-request', 'job-complete')
			console.log('Notified App of job completion')
		});
		authSocket.on('start-selected', (ids) => {
			ids.forEach((id) => {
				startTasksById(id)
			})
			console.log('Starting task ids')
		});
		authSocket.on('stop-selected', (ids) => {
			ids.forEach((id) => {
				stopTasksById(id)
			})
			console.log('Stopping task ids')
		});
		authSocket.on('delete-selected', (ids) => {
			ids.forEach((id) => {
				deleteTasksById(id)
			})
			console.log('Deleting task ids')
		});
		authSocket.on('notify-bot', (id) => {
			console.log('Mobile App Connected')
			front_logger('Mobile App Connected', 'good')
		});
		authSocket.on('user-left', (id) => {
			console.log('Mobile App Disconnected')
			front_logger('Mobile App Disconnected', 'warning')
		});
		authSocket.on('create-tasks', (taskArr) => {
			taskArr = JSON.stringify(taskArr)
			mainWindow.webContents.executeJavaScript(`document.createMobileTasks(${taskArr})`).then(function (value) {}).catch(function (err) {
				console.log(err);
			});
		});




		//front_logger('Mobile Api Online!', 'good')
	} catch (error) {
		console.log('Mobile app auth failed: ' + error.message)
		// front_logger('Mobile Api Authentication Failed', 'error')
	}

}
process.on('SIGINT', function () {
	process.exit(0);
})
