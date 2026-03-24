const bytenode = require('bytenode');
const v8 = require('v8');
// const {console} = require('./console')
const Client = require("../tls/client");
const UserAgent = require('user-agents');
const {
	randomUUID
} = require('crypto');
const cheerio = require('cheerio');
const {
	amzBeeBoop
} = require('../globals');
const API_BASE_URL = process.env.NOVA_API_BASE_URL || "http://127.0.0.1:3000";

function randomNumber(min, max) {
	return Math.random() * (max - min) + min;
}

var secchua = `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`;

function setSecChUa(s) {
	secchua = s;
}

function getSecChUa() {
	// console.log("curr: " + secchua)
	return secchua;
}

async function createClient(proxy = "") {
	// proxy = "http://localhost:8888" //todo: REMOVE
	var client = new Client();
	await client.init({
		type: "preset",
		preset: "random",
		http2Config: {
			http2Settings: [{
					"ID": "HEADER_TABLE_SIZE",
					"Value": 65536
				},
				{
					"ID": "MAX_CONCURRENT_STREAMS",
					"Value": 1000
				},
				{
					"ID": "INITIAL_WINDOW_SIZE",
					"Value": 6291456
				},
				{
					"ID": "MAX_HEADER_LIST_SIZE",
					"Value": 262144
				}
			],
			
		},
		proxy: proxy,
		pinnedCertificateAuthorities: [
			...amzBeeBoop, // AMZ - all regions
			//todo: break these up
			'5aaba4fb8cc216fc3e4875b32cd02a3a49e5720b1fcad890e8048f88ad57ad7e', // botbypass.com
			'b3d1c464976e725e599d3548180cb56311818f224e701f9d56f22e8079a7b396', // botbypass.com
			'b4229779897b2bc6e37a5f67b61dbf32c537845a621b9af7b61fdf89ca39d3f6', // botbypass.com
			'05deda1f2359a53a1c4c5f58f72517d6e18d95d8092f9e62ea6527953a9ea986', // botbypass.com
		],
	});
	return client
}
async function createWMClient() {
	var client = new Client();
	await client.init({
		type: "preset",
		preset: "chrome91",
		http2Config: {
			http2Settings: [{
					"ID": "HEADER_TABLE_SIZE",
					"Value": 65536
				},
				{
					"ID": "MAX_CONCURRENT_STREAMS",
					"Value": 1000
				},
				{
					"ID": "INITIAL_WINDOW_SIZE",
					"Value": 6291456
				},
				{
					"ID": "MAX_HEADER_LIST_SIZE",
					"Value": 262144
				}
			],
			"windowSizeIncrement": 15663105
		},
		// pinnedCertificateAuthorities: [
		// 	'ae82fa092a95f82e5d091a956d45' + '072bd3aa01d31584528d248efe6f022a6c88', //wm?
		// 	'6e1bb15c53cb26327033e0d7c8d4' + 'f0213a9f5f95ce5205621d3a00e936e9fcfa', //wm
		// 	'05deda1f2359a53a1c4c5f58f72517d6e18d95d8092f9e62ea6527953a9ea986', // wm queue
		// ]
	});
	return client
}
//timer function
const timer = function (ms) {
	return new Promise(function (res) {
		setTimeout(res, ms);
	})
}
// This function randomly generates a delay, the delay is in between min and max
async function dynamicDelay(time_1, time_2) {
	time = Math.floor(Math.random() * (time_2 - time_1 + 1)) + time_1;
	return new Promise(function (resolve) {
		setTimeout(resolve, time)
	});
}

function getRandomInt(min, max) {
	min = Math.ceil(min);
	max = Math.floor(max);
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(array) {
	var currentIndex = array.length,
		randomIndex;

	// While there remain elements to shuffle...
	while (0 !== currentIndex) {

		// Pick a remaining element...
		randomIndex = Math.floor(Math.random() * currentIndex);
		currentIndex--;

		// And swap it with the current element.
		[array[currentIndex], array[randomIndex]] = [
			array[randomIndex], array[currentIndex]
		];
	}

	return array;
}

function convertProxy(proxy) {
	if (proxy && proxy != 'local' && proxy != '' && !proxy.includes('http://')) {
		let ch = ':'; // Character to split by
		let proxy_found = proxy.split(ch).length - 1; // Counts the instances of ":" in the string
		if (proxy_found === 1) { // If there's only 1 ":" then nothingn has to be done
			// Heres the proxy format for the cluster
			return ('http://' + proxy)
		} else if (proxy_found === 3) { // If there's 3 ":" then it's a user:pass proxy and we need to reformat it
			split_proxy_ip = proxy.split(":") // Split the string by ":" and we then index this new array to reformat the proxy
			proxy_ip = split_proxy_ip[0]
			proxy_port = split_proxy_ip[1]
			proxy_user = split_proxy_ip[2]
			proxy_pass = split_proxy_ip[3]
			// Heres the proxy format for the cluster
			//console.log('Convert Proxy Returned: ' + 'http://' + proxy_user + ':' + proxy_pass + '@' + proxy_ip + ':' + proxy_port)
			return ('http://' + proxy_user + ':' + proxy_pass + '@' + proxy_ip + ':' + proxy_port)
		}
	} else {
		return "";
	}
}

function getNewHeaders(origHeaders) {
	var origHeadersClone = [ ... origHeaders ];
	var ect = parseInt(randomNumber(2, 6)).toString()
	var downlink = parseInt(randomNumber(5, 100)).toString()
	var rtt = parseInt(randomNumber(0, 100)).toString()
	var mobile_sec = parseInt(randomNumber(0, 2)).toString()
	var ua_sec_version = parseInt(randomNumber(100, 106)).toString()

	var sec_uas = [
		`"Chromium";v="${ua_sec_version}", "Google Chrome";v="${ua_sec_version}", "Not;A=Brand";v="99"`,
		`"Microsoft Edge";v=${ua_sec_version}, "Not)A;Brand";v="8", "Chromium";v=${ua_sec_version}`
	]
	var found_ua = sec_uas[Math.floor(Math.random() * sec_uas.length)]

	var random_headers = [
		[
			"downlink", downlink
		],
		[
			"ect", ect + "g"
		],
		[
			"rtt", rtt
		],
		[
			"sec-ch-ua", found_ua
		],
		[
			"sec-ch-ua-mobile", "?" + mobile_sec
		],
		[
			"sec-fetch-user", "?1"
		],
		[
			"sec-gpc", "1"
		]
	]

	//var random_headers = shuffle(random_headers)
	var starting_num = getRandomInt(0, random_headers.length - 2)
	var ending_num = getRandomInt((starting_num + 1), random_headers.length - 1)
	var headers_ToAdd = random_headers.slice(starting_num, ending_num)
	var hassecua = false;
	headers_ToAdd.forEach(function (header) {
		origHeadersClone.push([header[0], header[1]]);
		if (header[0].toLowerCase() === "sec-ch-ua") {
			hassecua = true;
		}
	})
	if (!hassecua) {
		origHeadersClone.push([
			"sec-ch-ua", found_ua
		])
	}

	var headerCorrectOrder = [
		"host",
		"connection",
		// "cache-control",
		// "device-memory",
		"rtt",
		"downlink",
		"ect",
		"sec-ch-ua",
		"sec-ch-ua-mobile",
		"sec-ch-ua-full-version",
		"sec-ch-ua-arch",
		"sec-ch-ua-platform",
		"sec-ch-ua-platform-version",
		"sec-ch-ua-model",
		"upgrade-insecure-requests",
		"user-agent",
		"accept",
		"sec-fetch-site",
		"sec-fetch-mode",
		"sec-fetch-user",
		"sec-fetch-dest",
		"referer",
		"accept-encoding",
		"accept-language",
		"cookie"
	];

	var newHeaders = [];
	for (var header of headerCorrectOrder) {
		for (var i = 0; i < origHeadersClone.length; i++) {
			var oHeader = origHeadersClone[i];
			if (header == oHeader[0]) {
				newHeaders.push([oHeader[0], oHeader[1]]);
				origHeadersClone.splice(i, 1);
				break;
			}
		}
	}

	for (var header of origHeadersClone) {
		var found = false;
		for (var newHeader of newHeaders) {
			if (newHeader[0] == header[0]) {
				found = true;
				break;
			}
		}
		if (!found) {
			newHeaders.push([
				header[0],
				header[1]
			]);
		}
	}

	return newHeaders;
}

function getFormattedTime(date) {
	var d = date || new Date();
	var z = n => ('0' + n).slice(-2);
	var zz = n => ('00' + n).slice(-3);
	return `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}.${zz(d.getMilliseconds())}`;
}

function getSimpleFormattedTime(date) {
	var d = date || new Date();
	var z = n => ('0' + n).slice(-2);
	var zz = n => ('00' + n).slice(-3);
	return `${z(d.getHours())}:${z(d.getMinutes())}`;
}

function getHtmlValue(body, name) {
	var exp1 = new RegExp(`${name}\"(\\s+)value=\"(.*?)\"`)
	var exp2 = new RegExp(`value=\"([^\"]*?)\"(\\s+)id=\"${name}\"`)
	var exp3 = new RegExp(`${name}\'(\\s+)value=\'(.*?)\'`)
	var exp4 = new RegExp(`${name}\"(.*?)value=\"(.*?)\"`)

	var m1 = exp1.exec(body)
	var m2 = exp2.exec(body)
	var m3 = exp3.exec(body)
	var m4 = exp4.exec(body)

	if (m1 && m1.length > 0)
		return m1[2]
	else if (m2 && m2.length > 0)
		return m2[1]
	else if (m3 && m3.length > 0)
		return m3[2]
	else if (m4 && m4.length > 0)
		return m4[2]
	return ""
}

function randUserAgent(device = 'mobile') {
	return new UserAgent([
		/Chrome\/10/,
		{
			deviceCategory: device
		}
	]).toString()
}

function replaceCookieValue(cookieString, name, value) {
	if (cookieString.includes(name + "=")) {
		var re = new RegExp(`(?<=${name}=)[^;]*`)
		return (cookieString.replace(re, value));
	} else {
		return cookieString + name + "=" + value + ";";
	}
}

function getCookieValue(cookieString, name) {
	if (cookieString.includes(name + "=")) {
		var re = new RegExp(`(?<=${name}=)[^;]*`)
		return {
			success: true,
			val: cookieString.match(re)[0]
		};
	} else {
		return {
			success: false
		};
	}
}

function bt(s, prefix, suffix) { // get between text
	if (!s || s.length == 0) return ''
	var i = s.indexOf(prefix)
	if (i <= 0) return ''

	s = s.substring(i + prefix.length)

	if (!suffix) return s

	i = s.indexOf(suffix)
	return i >= 0 ? s.substring(0, i) : s
}


async function clearCart(task, keepItemId, attempt) {
	if (!attempt) {
		attempt = 0;
	}
	var profile = task.billing_profile
	try {
		var proxy = ""
		if (task.proxy_list.name === 'Local IP' || task.proxy_list.items.length == 0) {
			proxy = ""
		} else {
			proxy = task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj;
		}
		if (!task.client) {
			task.client = await createClient(proxy);
		}
		try {
			if (typeof task.client.request !== "function") {
				task.client = await createClient(proxy);

			}
		} catch (error) {
			console.log("Creating new task client")
			task.client = await createClient(proxy);

		}

		var response = await task.client.request({
			// "url": "https://www.amazon." + task.domain + "/gp/cart/view.html?ref_=nav_cart",
			url: `https://www.amazon.${task.domain}/gp/cart/view.html?ref_=nav_cart`,
			headers: getNewHeaders([
				["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
				["accept-language", "en-US,en;q=0.9,la;q=0.8"],
				["user-agent", randUserAgent()],
				["sec-ch-ua-mobile", "?0"],
				["sec-fetch-dest", "document"],
				["sec-fetch-mode", "navigate"],
				["sec-fetch-site", "none"],
				["sec-fetch-user", "?1"],
				["upgrade-insecure-requests", "1"],
				["cookie", profile.cookieString],
			]),
			method: "GET"
		});
		if (response.statusCode != 200) {
			if (attempt < 5) {
				await timer(100)
				return await clearCart(task, keepItemId, attempt++);
			} else {
				console.log(`couldn't clear cart. (${task.billing_profile.email})`)
				return {
					status: 'max'
				}
			}
		}

		var body = response.body;
		var requestID = encodeURIComponent(getHtmlValue(body, "requestID"));
		var timeStamp = encodeURIComponent(getHtmlValue(body, "timeStamp"));
		var token = encodeURIComponent(getHtmlValue(body, "token"));
		var itemIdArr = [];
		var encodedOfferingsArr = [];
		const matches = body.matchAll(/data-itemid="C([a-zA-Z0-9\-]+)/g)
		const encodedOfferings = body.matchAll(/data-encoded-offering="([^"]+)/g)
		for (const match of matches) {
			var itemId = match[1]
			if (!itemIdArr.includes(encodeURIComponent(itemId)) && itemId != keepItemId) {
				itemIdArr.push(encodeURIComponent(itemId))
			}
		}
		for(const encodedOffering of encodedOfferings) {
			var encodedOid = encodedOffering[1]
			encodedOfferingsArr.push(encodedOid)
		}
		for (i = 0; i < itemIdArr.length; i++) {
			var attempt2 = 0;
			do {
				try {
					var res2 = await task.client.request({
						"url": "https://www.amazon." + task.domain + "/cart/ref=ox_sc_cart_actions_1",
						"headers": getNewHeaders([
							["accept", "application/json, text/javascript, */*; q=0.01"],
							["accept-language", "en-US,en;q=0.9,la;q=0.8"],
							["content-type", "application/x-www-form-urlencoded; charset=UTF-8;"],
							["user-agent", randUserAgent()],
							["sec-ch-ua-mobile", "?0"],
							["sec-fetch-dest", "empty"],
							["sec-fetch-mode", "cors"],
							["sec-fetch-site", "same-origin"],
							["x-aui-view", "Desktop"],
							["x-requested-with", "XMLHttpRequest"],
							["cookie", profile.cookieString],
							["referer", "https://www.amazon." + task.domain + "/gp/cart/view.html?ref_=nav_cart"]
						]),
						"body": `submit.delete.C${itemIdArr[i]}=1&encodedOffering=${encodedOfferingsArr[i]}&requestID=${requestID}&timeStamp=${timeStamp}&token=${token}&pageAction=delete-active&actionItemID=C${itemIdArr[i]}&actionType=delete`,
						"method": "POST"
					});
				} catch (error) {
					console.log(error)
				}
				await timer(100)

				attempt2++;
			} while (res2.statusCode != 200 && attempt2 < 5)
			if (attempt2 >= 5) {
				return {
					status: 'max'
				}
			}
		}
		//CLOSE CLIENT HERE
		return {
			status: 'success'
		}
	} catch (error) {
		console.log(error)
		console.log("Failed With Proxy: " + proxy)
		console.log('Error clearing cart.')
		return {
			status: 'error'
		}
	}
}

async function getApi(task, attempt) {
	try {
		if (!attempt) {
			attempt = 0;
		} else if (attempt > 5) {
			return {
				amazonApiCsrfToken: "",
				profileid: task.billing_profile.id
			}
		}
		console.log('getting ' + task.billing_profile.id)
		if (!task.client) {
			task.client = await createClient()
		}
		if (!task.client.request) {
			task.client = await createClient()

		}
		if (task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length != 0) {
			task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
		}
		var res = await task.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			"url": "https://www.amazon." + task.domain + "/stores/slot/share?slashargs=&ref_=ast_bln&pageId=" + task.pageID + "&ingress=0&visitId=" + randomUUID(),
			"headers": getNewHeaders([
				["accept", "text/html,*/*"],
				["sec-fetch-mode", "cors"],
				["sec-fetch-site", "same-origin"],
				["sec-fetch-dest", "empty"],
				["sec-fetch-user", "?1"],
				["upgrade-insecure-requests", "1"],
				["referer", "https://www.amazon." + task.domain + "/stores/page/" + task.pageID + "?ref_=ast_bln"],
				["x-requested-with", "XMLHttpRequest"],
				["cookie", task.billing_profile.cookieString]
			]),
			"body": null,
			"method": "GET"
		});
		task.amazonApiCsrfToken = bt(res.body, `"amazonApiCsrfToken":"`, `"`);
		console.log(task.amazonApiCsrfToken)
		return {
			amazonApiCsrfToken: task.amazonApiCsrfToken,
			profileid: task.billing_profile.id
		}
	} catch (error) {
		console.log(error);
		attempt++;
		await timer(1000);
		getApi(task, attempt);
	}
}


async function getNewPX3(task, cookieString, type) {
	try {
		await task.client.changeProxy(null);
		var px_attempts = 0;
		while (px_attempts < 5) {
			try {
				if (!task.proxy_list || task.proxy_list.name === 'Local IP' || task.proxy_list.items.length === 0) { //if localhost/no proxy, cannot work?
					console.log(`${task.id} | Walmart cannot work without a proxy`);
					// updateTaskStatus(task.id, 'Needs Proxy');
					// front_logger(`${task.id} | Walmart cannot work without a proxy`, 'error');
					return {
						success: false,
						err: "no_proxy"
					}
				}
				var headers = [
					["accept", "text/plain, /; q=0.01"],
					["accept-encoding", "gzip, deflate, br"],
					["accept-language", "en-US,en;q=0.9"],
					["content-type", "application/x-www-form-urlencoded"],
					["authorization", "novabot69"]
				];
				var proxy = task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].value;
				var res = await task.client.request({
					pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
					url: `${API_BASE_URL}/api/pxapi`,
					body: `proxy=${encodeURIComponent(proxy)}&type=${type}`,
					headers: headers,
					method: "POST",
					timeout: 180000
				});
				res.body = JSON.parse(res.body);
				// console.log(res.body) //shows response
				if (res.statusCode == 200) {
					cookieString = replaceCookieValue(cookieString, "_px3", res.body.cookie);
					task.billing_profile.user_agent.string = res.body.ua;
					return {
						success: true,
						cookieString: cookieString
					}
				} else if (res.statusCode == 404) { //if px api says status 200 but "request failed" (ROTATE PROXY)
					console.log(`${task.id} | px failed -- rotating proxy (attempt: ${px_attempts})`);
				} else if (res.statusCode == 500) { //no bueno
					console.log(`${task.id} | px fatal err`);
					return {
						success: false,
						err: "failed"
					}
				}
			} catch (error) {
				if (error.includes('Timeout')) {
					console.log(`${task.id} | px timed out (more than 180s))`)
				} else {
					console.log(error);
				}
			}
			px_attempts++;
		}
		console.log(`${task.id} | px failed -- hit max attempts`);
		return {
			success: false,
			err: "max_attempts"
		}
	} catch (error) {
		console.log(error);
	}

}

async function getNewPX3Profile(profile, client, cookieString, type) {
	try {
		await client.changeProxy(null);
		var px_attempts = 0;
		while (px_attempts < 5) {
			try {
				if (profile.proxy == null || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') { //if localhost/no proxy, cannot work?
					console.log(`${profile.id} | Cannot solve captcha without profile proxy.`);
					// front_logger(`${profile.id} | Cannot solve captcha without profile proxy.`, 'error');
					return {
						success: false,
						err: "no_proxy"
					}
				}
				var headers = [
					["accept", "text/plain, /; q=0.01"],
					["accept-encoding", "gzip, deflate, br"],
					["accept-language", "en-US,en;q=0.9"],
					["content-type", "application/x-www-form-urlencoded"],
					["authorization", "novabot69"]
				];
				var proxy = convertProxy(profile.proxy);
				var res = await client.request({
					pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
					url: `${API_BASE_URL}/api/pxapi`,
					body: `proxy=${encodeURIComponent(proxy)}&type=${type}`,
					headers: headers,
					method: "POST",
					timeout: 180000
				});
				res.body = JSON.parse(res.body);
				// console.log(res.body) //shows response
				if (res.statusCode == 200) {
					cookieString = replaceCookieValue(cookieString, "_px3", res.body.cookie);
					profile.user_agent.string = res.body.ua;
					return {
						success: true,
						cookieString: cookieString,
						ua: res.body.ua
					}
				} else if (res.statusCode == 404) { //if px api says status 200 but "request failed" (ROTATE PROXY)
					console.log(`${profile.id} | px failed -- rotating proxy (attempt: ${px_attempts})`);
				} else if (res.statusCode == 500) { //no bueno
					console.log(`${profile.id} | px fatal err`);
					return {
						success: false,
						err: "failed"
					}
				}
			} catch (error) {
				if (error.message.includes('Timeout')) {
					console.log(`${task.id} | px timed out (more than 180s))`)
				} else {
					console.log(error);
				}
			}
			px_attempts++;
		}
		console.log(`${profile.id} | px failed -- hit max attempts`);
		return {
			success: false,
			err: "max_attempts"
		}
	} catch (error) {
		console.log(error);
	}

}

module.exports = {
	bt,
	getCookieValue,
	replaceCookieValue,
	randUserAgent,
	getHtmlValue,
	createClient,
	randomNumber,
	timer,
	dynamicDelay,
	getRandomInt,
	shuffle,
	getNewHeaders,
	getFormattedTime,
	getSimpleFormattedTime,
	convertProxy,
	clearCart,
	getApi,
	createWMClient,
	getNewPX3,
	getNewPX3Profile,
	setSecChUa,
	getSecChUa
}
