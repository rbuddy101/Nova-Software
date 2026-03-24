const Client = require("../tls/client");
const UserAgent = require('user-agents');
const {
	randomUUID
} = require('crypto');


function randomNumber(min, max) {
	return Math.random() * (max - min) + min;
}

var secchua = `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`;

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
		return proxy;
	}
}

function getNewHeaders(origHeaders) {
	var origHeadersClone = [ ... origHeaders ];
	var ect = parseInt(randomNumber(2, 6)).toString()
	var downlink = parseInt(randomNumber(5, 100)).toString()
	var rtt = parseInt(randomNumber(0, 100)).toString()
	var mobile_sec = parseInt(randomNumber(0, 2)).toString()
	var ua_sec_version = parseInt(randomNumber(91, 102)).toString()

	var sec_uas = [
		"\" Not A;Brand\";v=\"99\", \"Chromium\";v=\"" + ua_sec_version + "\", \"Google Chrome\";v=\"" + ua_sec_version + "\"",
		"\" Not;A Brand\";v=\"99\", \"Microsoft Edge\";v=\"" + ua_sec_version + "\", \"Chromium\";v=\"" + ua_sec_version + "\""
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
	var exp2 = new RegExp(`value=\"(.*?)\"(\\s+)id=\"${name}\"`)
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

function randUserAgent() {
	return new UserAgent([
		/Chrome\/9/,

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






module.exports = {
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
	setSecChUa,
	getSecChUa
}