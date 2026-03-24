const bytenode = require('bytenode');
const v8 = require('v8');
const fetch = require('node-fetch');
const fs = require('fs');
const cheerio = require('cheerio');
const UserAgent = require('user-agents');
const axios = require('axios-https-proxy-fix');
// Save Session Cookies
const puppeteer = require('puppeteer-extra');
const useProxy = require('puppeteer-page-proxy');
const Client = require('../tls/client');
const {
	Cluster
} = require('puppeteer-cluster');
// add stealth plugin and use defaults (all evasion techniques)
const StealthPlugin = require('puppeteer-extra-plugin-stealth')
puppeteer.use(StealthPlugin());


const {
	convertProxy
} = require('./taskFunctions');
const {
	sendNewCookies,
	updateProfileStatus
} = require('../main');

module.exports = {
	amazonLogin,
	useAmazon_cookies,
	amazonBrowser,
	generateAmazonAccount,
	startCluster,
	stopCluster,
	returnChrome
}
const AmazonLogin = require('./login');

const timer = function (ms) {
	return new Promise(function (res) {
		setTimeout(res, ms);
	})
}

const getChrome = require('../get-chrome');

function returnChrome() {
	return getChrome;
}

const {
	dialog
} = require('electron');
const { createClient, getHtmlValue } = require('../functions/functions')

async function startCluster(isVisible) {
	isVisible = !isVisible;
	cluster = await Cluster.launch({
		concurrency: Cluster.CONCURRENCY_CONTEXT,
		puppeteer,
		timeout: 100000000,
		maxConcurrency: 25,
		workerCreationDelay: 1000,
		puppeteerOptions: {
			headless: isVisible,
			executablePath: getChrome.path,
		},
		args: [
			"--no-sandbox",
			"--disable-setuid-sandbox",
			'--no-first-run',
			'--no-zygote',
			'--disable-web-security'
		],

	});
	console.log('Starting Cluster');
}

function stopCluster() {
	if (typeof cluster !== 'undefined')
		cluster.close()
}


async function amazonLogin(profile, isVisible) {
	if (typeof profile.domain === 'undefined') {
		profile.domain = 'com';
	}
	if (!isVisible) {
		var signinurl = `https://www.amazon.com/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.com%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=usflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`;
		switch (profile.domain) {
			case 'ca':
				signinurl = `https://www.amazon.ca/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.ca%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=caflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`;
				break;
			case 'co.uk':
				signinurl = `https://www.amazon.co.uk/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.co.uk%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=gbflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`;
				break;
			case 'co.jp':
				signinurl = `https://www.amazon.co.jp/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.co.jp%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=jpflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`;
				break;
			case 'it':
				signinurl = `https://www.amazon.it/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.it%2F%3Fref_%3Dnav_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=itflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`;
				break;
		}
		var amz = new AmazonLogin({
			email: profile.email,
			password: profile.password,
			proxy: profile.proxy,
			signinurl: signinurl,
			domain: profile.domain
		})
		await amz.Initialize();
		return await amz.Login();
	}
	//await startCluster()
	console.log('Amazon login task told Cluster to start')

	default_timeout = 10000 // 10 second timeout

	try {
		let loginResult = await cluster.execute(profile, amazonClusterLogin)
		return loginResult
	} catch (error) {
		console.log(error)
		return {
			status: 'failed-browser'
		}
	}

}
async function solveCaptcha(page) {
	var errors = 0
	while (errors < 5) {
		try {
			//console.log('Checking for captcha')
			await page.waitForSelector('#captchacharacters');
			console.log('Solving captcha')
			await timer(300)
			await page.click('#captchacharacters')
			var capthcaUrl = await page.evaluate((sel) => {
				return document.querySelector(sel).getAttribute('src');
			}, 'body > div > div.a-row.a-spacing-double-large > div.a-section > div > div > form > div.a-row.a-spacing-large > div > div > div.a-row.a-text-center > img');
			console.log(capthcaUrl)
			var capthcaData = {
				captcha: capthcaUrl
			}
			response = await axios.request({
				"url": process.env.CAPTCHA_SOLVER_URL || `http://127.0.0.1:9000/solve`,
				"data": capthcaData,
				"method": "POST",
				"timeout": 0
			});
			var answer = response.data
			await timer(500)

			await page.type('#captchacharacters', answer, {
				delay: 1
			})
			await page.keyboard.press('Enter')
		} catch (error) {
			errors++
			if (error.message.indexOf('Protocol error') !== -1) {
				break;
			} else if (error.message.indexOf('timeout') !== -1) {

			} else {
				console.log(error.message)

			}
		}
		await timer(1000)
	}
}

async function solveLoginCaptcha(page, profile) {
	while (true) {
		try {
			console.log('Checking for login captcha')
			await page.waitForSelector('#auth-captcha-image');
			console.log('Solving captcha')
			await timer(300)

			// var capthcaUrl = encodeURIComponent(await page.evaluate((sel) => {
			//     return document.querySelector(sel).getAttribute('src');
			// }, '#auth-captcha-image'))
			// console.log(capthcaUrl)
			// var capthcaData = {
			//     captcha: capthcaUrl
			// }
			// response = await axios.request({
			//     "url": process.env.CAPTCHA_SOLVER_URL || `http://127.0.0.1:9000/solve`,
			//     "data": capthcaData,
			//     "method": "POST",
			//     "timeout": 0
			// });
			// var answer = response.data
			// await page.keyboard.press("Tab");
			// await timer(300)
			// await page.keyboard.press("Tab");
			// await timer(300)
			// await page.keyboard.press("Tab");
			// await timer(300)
			// await page.keyboard.press("Tab");
			// await timer(300)
			// await page.keyboard.press("Tab");
			// await page.keyboard.type(answer)
			await page.click('#ap_password')
			await timer(300)
			await page.type('#ap_password', profile.password, {
				delay: 1
			})
			break;
			// await timer(500)
			// await page.keyboard.press('Enter')
			// await page.click('#signInSubmit')
		} catch (error) {
			console.log(error.message)
			if (error.message.indexOf('Protocol error') !== -1) {
				break;
			}
		}
		await timer(1000)
	}
}

const amazonClusterLogin = async function ({
	page,
	data: profile
}) {
	try {
		try {
			await page.evaluateOnNewDocument(() => {
				Object.defineProperty(navigator, 'webdriver', {
					get: () => false,
				});
			});
			await page.evaluateOnNewDocument(() => {
				const originalQuery = window.navigator.permissions.query;
				return window.navigator.permissions.query = (parameters) => (
					parameters.name === 'notifications' ?
					Promise.resolve({
						state: Notification.permission
					}) :
					originalQuery(parameters)
				);
			});
			console.log('Profile proxy: ' + profile.proxy)
			if (!profile.proxy || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {
				console.log('Using local profile: ' + profile.proxy)
				profile.proxy = 'local'
			} else {
				if (profile.proxy.indexOf('//') != -1) {
					console.log('Profile using existing proxy: ' + profile.proxy)
					await useProxy(page, profile.proxy);
				} else if (profile.proxy.indexOf('//') == -1) {
					console.log('Converting Proxy: ' + profile.proxy)
					proxy = convertProxy(profile.proxy)
					console.log('Converted Proxy: ' + proxy)
					await useProxy(page, proxy);
				}
			}
		} catch (error) {
			console.log(error)
		}
		let email_selector = '#ap_email_login'
		console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
		if (profile.user_agent.type == 'Desktop') {
			profile.user_agent.type = 'desktop'

		} else if (profile.user_agent.type == 'Mobile') {
			email_selector = '#ap_email_login'
			profile.user_agent.type = 'mobile'
		}
		userAgent = new UserAgent([
			/Chrome\/10/,
			{
				deviceCategory: profile.user_agent.type
			}]).toString()
		await page.setDefaultNavigationTimeout(0);
		await page.setDefaultTimeout(0);
		if (profile.user_agent.type === 'desktop') {
			{
				finalUA = new UserAgent([
					/Chrome\/10/,
					{
						deviceCategory: 'desktop'
					}]).toString()
				profile.user_agent.string = userAgent.toString();

			}
		} else {
			finalUA = new UserAgent([
				/Chrome\/10/,
				{
					deviceCategory: 'mobile'
				}]).toString()
		}
		profile.user_agent.type = 'mobile'
		if (profile.user_agent.type === 'mobile') {
			userAgent = new UserAgent([
				/Chrome\/10/,
				{
					deviceCategory: 'mobile'
				}]).toString()
			profile.user_agent.string = userAgent.toString();
			await page.setUserAgent(profile.user_agent.string);
			userAgentChromeVers = userAgent.toString().substr(userAgent.toString().indexOf('Chrome/') + 7, 2)
			await page.setExtraHTTPHeaders({
				'sec-ch-ua': `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`,
				'sec-ch-ua-mobile': `?1`
			})

		} else {
			userAgent = new UserAgent([
				/Chrome\/10/,
				{
					deviceCategory: 'desktop'
				}]).toString()
			profile.user_agent.string = userAgent.toString();
			await page.setUserAgent(profile.user_agent.string);
			userAgentChromeVers = userAgent.toString().substr(userAgent.toString().indexOf('Chrome/') + 7, 2)
			await page.setExtraHTTPHeaders({
				'sec-ch-ua': `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`,
				'sec-ch-ua-mobile': `?0`
			})
		}
		console.log('Using user agent: ' + profile.user_agent.string)


		await page.evaluateOnNewDocument(() => {
			delete navigator.__proto__.webdriver;
		});
		switch (profile.domain) {
			case 'com':
				await page.goto(`https://www.amazon.com/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.com%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=usflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`);
				break;
			case 'ca':
				await page.goto(`https://www.amazon.ca/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.ca%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=caflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`);
				break;
			case 'co.uk':
				await page.goto(`https://www.amazon.co.uk/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.co.uk%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=gbflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`);
				break;
			case 'co.jp':
				await page.goto(`https://www.amazon.co.jp/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.co.jp%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=jpflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`);
				break;
			case 'it':
				await page.goto(`https://www.amazon.it/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.it%2F%3Fref_%3Dnav_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=itflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&`);
				break;
		}
		await timer(300)
		let cacheAccess = await page.evaluate(() => {
			let el = document.querySelector("#ERR_CACHE_ACCESS_DENIED")
			return el ? el.innerText : ""
		})
		if (cacheAccess !== '') {
			let dialog_options = {
				title: 'Amazon Login',
				message: `${profile.email} Proxy Error`,
				detail: `Your proxy is either entered correctly, offline, or not authorized correctly.`
			};
			dialog.showMessageBox(dialog_options);
			return {
				status: 'failed'
			}
		}
		async function AmazonLoginOnly(profile, page, attempt) {
			try {
				// if (attempt == 1) {
				await page.waitForSelector('form[name="signIn"]') //find page then check selectors
				console.log('found signin page')
				if (await page.$('#ap_email_login')) { //if this signin page
					await page.click('#ap_email_login');
					await timer(300)
					await page.type(email_selector, profile.email, {
						delay: 1
					})
					await page.keyboard.press('Enter');
					await timer(300)
					// }
				} else if (await page.$('#ap_email')) { //if other signin page (jp atm)
					await page.click('#ap_email');
					await timer(300)
					await page.type('#ap_email', profile.email, {
						delay: 1
					})
				}
				await page.waitForSelector("#ap_password");
				try {
					const showPasswordBox = await page.$('#auth-signin-show-password-checkbox');
					const isShowPasswordBoxChecked = await (await showPasswordBox.getProperty("checked")).jsonValue();
					if (isShowPasswordBoxChecked) { //if show password is checked
						await page.click('#auth-signin-show-password-checkbox');
					}
				} catch (err) {
					try {
						const showPasswordBox = await page.$('#auth-show-password-checkbox');
						const isShowPasswordBoxChecked = await (await showPasswordBox.getProperty("checked")).jsonValue();
						if (isShowPasswordBoxChecked) { //if show password is checked
							await page.click('#auth-show-password-checkbox');
						}
					} catch (err) {}
				}

				await timer(300)
				await page.click('#ap_password')
				await timer(300)
				await page.type('#ap_password', profile.password, {
					delay: 1
				})
				await timer(300)
				const keepSignedInelement = await page.$('input[name="rememberMe"]');
				const isKeepSignedInChecked = await (await keepSignedInelement.getProperty("checked")).jsonValue();
				if (!isKeepSignedInChecked) { //if keep me signed in not checked
					await page.click('#a-page > div.a-container > div:nth-child(3) > form > div.a-row.a-spacing-base > div > label > i');
					await timer(500)
				}
				await page.keyboard.press('Enter')
				await page.waitForNavigation({
					waitUntil: 'domcontentloaded'
				});
				let productType = await page.evaluate(() => {
					let el = document.querySelector("#resend-approval-link")
					return el ? el.innerText : ""
				})
				if (productType !== '') {
					//show email dialog
					let dialog_options = {
						title: 'Amazon Login',
						message: `${profile.email} requires 2fa approval`,
						detail: `${profile.email} requires 2fa approval`
					};
					dialog.showMessageBox(dialog_options);
					updateProfileStatus(profile.id, 'Awaiting Email Approval');
				}

				async function handlePhoneButton() {
					try {
						await page.waitForSelector('#ap-account-fixup-phone-skip-link', {
							timeout: 180000
						});
						await page.click('#ap-account-fixup-phone-skip-link');
					} catch (err) {
						console.log('No phone confirmation')
					}
					return 'success';
				}

				handlePhoneButton()

				await page.waitForSelector('.nav-search-field');

				if (productType !== '') {
					//show email dialog
					let dialog_options = {
						title: 'Amazon Login',
						message: `${profile.email} 2fa approved`,
						detail: `${profile.email} 2fa approved`
					};
					dialog.showMessageBox(dialog_options);
					updateProfileStatus(profile.id, 'Email Approved');
				}


			} catch (error) {
				console.log(error)
			}

			console.log('passed 2fa');
		}
		await AmazonLoginOnly(profile, page, 1)
		//await timer(69000)
		await page.goto(`https://www.amazon.${profile.domain}/cpe/yourpayments/settings/manageoneclick?ref_=v1c_title`, {
			waitUntil: 'domcontentloaded'
		})
		try {
			await page.click('.a-switch-control');
			updateProfileStatus(profile.id, 'Enabling 1-Click');
			await timer(2500)
			profile.type = 'Normal'
		} catch (error) {
			console.log('Could not click 1-click, might be Business/ Teen acc')
			profile.type = 'Business/ Teen'
		}
		if (profile.type == 'Business/ Teen') {
			await page.goto('https://www.amazon.com/all-new-Echo-Dot/dp/B07XJ8C8F5?tag=mms321-20', {
				waitUntil: 'domcontentloaded'
			})
			await page.waitForSelector('#unifiedLocation1ClickAddress')
			profile.addressID = await page.$eval('#unifiedLocation1ClickAddress', function (element) {
				return element.getAttribute('value');
			})
			console.log(profile.addressID)
		}
		updateProfileStatus(profile.id, 'Finishing 1st login');

		if (profile.type !== 'Business/ Teen') {
			try {
				await page.goto(`https://www.amazon.${profile.domain}/gp/cart/view.html?ref_=nav_cart`, {
					waitUntil: 'domcontentloaded'
				})
				await page.waitForSelector('#unifiedLocation1ClickAddress')
				profile.addressID = await page.$eval('#unifiedLocation1ClickAddress', function (element) {
					return element.getAttribute('value');
				})
				profile.csrf = await page.$eval('input[name=token]', function (element) {
					return encodeURIComponent(element.getAttribute('value'));
				})
				console.log('Profile csrf: ' + profile.csrf)
			} catch (error) {
				console.log(error)
			}
		}

		// finished 1st login
		await page.goto(`https://www.amazon.${profile.domain}/gp/flex/sign-out.html?path=%2Fgp%2Fyourstore%2Fhome&amp;signIn=1&amp;useRedirectOnSuccess=1&amp;action=sign-out&amp;ref_=nav_AccountFlyout_signout`, {
			waitUntil: 'networkidle2'
		})

		// Logs out, then back in
		await AmazonLoginOnly(profile, page, 2)
		// After 2nd login
		profile.current_status = 'success'
		await page.waitForSelector('.nav-search-field');
		profile.cookiesObject = await page.cookies()
		profile.cookieString = ''
		profile.sid = ''
		for (i = 0; i < profile.cookiesObject.length; i++) {
			if (profile.sid == '' && profile.cookiesObject[i].name == 'session-id') {
				profile.sid = profile.cookiesObject[i].value
			}
			profile.cookieString = profile.cookieString + profile.cookiesObject[i].name + '=' + profile.cookiesObject[i].value + ';'
		}
		clearCart(profile);

		console.log('Session has been saved');
		cook_toSend = {
			cookieString: profile.cookieString,
			addressID: profile.addressID,
			module: profile.module,
		}

		if (finalUA == "desktop") {
			console.log('Desktop login, done using mobile ua')
		} else {
			finalUA = userAgent.toString()
		}

		sendNewCookies(cook_toSend)
		return {
			csrf: profile.csrf,
			status: profile.current_status,
			cookie: JSON.stringify(profile.cookiesObject),
			cookieString: profile.cookieString,
			sid: profile.sid,
			proxy: profile.proxy,
			type: profile.type,
			addressID: profile.addressID,
			user_agent: finalUA,
			domain: profile.domain
		}

	} catch (error) {
		console.log(error.message)
		if (error.message.indexOf("net::ERR_FAILED") !== -1) {
			console.log("Dead proxy")
			return {
				status: 'bad-proxy'
			}
		}
		console.log(error)
		console.log('Profile could not log in')
		return {
			status: 'failed'
		}
	}

}

async function generateAmazonAccount(profile) {
	try {
		default_timeout = 10000 // 10 second timeout
		try {
			try {
				console.log('Starting Browser from path: ' + getChrome.path)
				var args = [];
				var proxySplit = profile.proxy.split(':');
				if (proxySplit.length > 1) {
					args.push(`--proxy-server=${proxySplit[0]}:${proxySplit[1]}`)
				}
				var browser = await puppeteer.launch({
					executablePath: getChrome.path,
					headless: false,
					args: args


				});
				var page = await browser.newPage();
				if (proxySplit.length == 4) {
					await page.authenticate({
						username: proxySplit[2],
						password: proxySplit[3]
					})
				}
			} catch (error) {
				console.log(error)
				return {
					status: 'failed-browser'
				}
			}
			// console.log('Profile proxy: ' + profile.proxy)
			// if (profile.proxy.indexOf('http://' == -1)) {
			//     console.log('converting proxy: ' + profile.proxy)
			//     profile.proxy = convertProxy(profile.proxy)
			//      // Removes taks proxy to use local host
			// } else if(profile.proxy.indexOf('http://' != -1)) {
			//     console.log('using existing proxy: ' + profile.proxy)
			//     await useProxy(page, profile.proxy); // Removes taks proxy to use local host
			// await useProxy(page, profile.proxy);
			// }
			// try {
			//     if (!profile.proxy || profile.proxy == 'local') {
			//         console.log('Using local profile: ' + profile.proxy)
			//         profile.proxy = 'local'
			//     } else {
			//         if (profile.proxy.indexOf('//') != -1) {
			//             console.log('Profile using existing proxy: ' + profile.proxy)
			//             await useProxy(page, profile.proxy);
			//         } else if (profile.proxy.indexOf('//') == -1) {
			//             console.log('Converting Proxy: ' + profile.proxy)
			//             proxy = convertProxy(profile.proxy)
			//             console.log('Converted Proxy: ' + proxy)
			//             await useProxy(page, proxy);
			//         }
			//     }
			// } catch (error) {
			//     console.log(error)
			// }

			console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
			if (profile.user_agent.type == 'Desktop') {
				profile.user_agent.type = 'desktop'

			} else if (profile.user_agent.type == 'Mobile') {
				email_selector = '#ap_email_login'
				profile.user_agent.type = 'mobile'
			}

			if (profile.user_agent.type === 'mobile') {
				profile.user_agent.string = new UserAgent({
					deviceCategory: 'mobile'
				}).toString()
				await page.setUserAgent(profile.user_agent.string);
				await page.setViewport({
					height: 812,
					width: 375,
					isMobile: true
				})
				userAgentChromeVers = profile.user_agent.string.substr(profile.user_agent.string.indexOf('Chrome/') + 7, 2)
				await page.setExtraHTTPHeaders({
					'sec-ch-ua': `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`,
					'sec-ch-ua-mobile': `?1`
				})
			} else {
				profile.user_agent.string = new UserAgent({
					deviceCategory: 'desktop'
				}).toString()
				await page.setUserAgent(profile.user_agent.string);
				userAgentChromeVers = profile.user_agent.string.substr(profile.user_agent.string.indexOf('Chrome/') + 7, 2)
				await page.setExtraHTTPHeaders({
					'sec-ch-ua': `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`,
					'sec-ch-ua-mobile': `?1`
				})
			}
			try {
				await timer(100)
				await page.goto(`https://www.amazon.${profile.domain}/account`);
				if (profile.user_agent.type === 'desktop') {
					await page.waitForSelector("#createAccountSubmit");
					await timer(100)
					await page.click('#createAccountSubmit')
				} else {
					await page.waitForSelector('#register_accordion_header');
					await timer(100)
					await page.click('#register_accordion_header')
				}
				await timer(100)
				await page.waitForSelector("#ap_email_login");
				await timer(100)
				await page.type('#ap_email_login', profile.email, {
					delay: 50
				})
				await timer(100)
				await page.waitForSelector("#ap_password");
				await page.type('#ap_password', profile.password, {
					delay: 50
				})
				await timer(100)
				if (profile.user_agent.type === 'desktop') {
					await page.type('#ap_password_check', profile.password, {
						delay: 50
					})
				}

			} catch (error) {
				console.log(error)
				return {
					status: 'failed'
				}
			}


			return {
				status: 'success',
				cookie: JSON.stringify(profile.cookiesObjecty),
				cookieString: profile.cookieString,
				sid: profile.sid,
				proxy: profile.proxy,
				type: profile.type,
				addressID: profile.addressID,
				user_agent: {
					type: profile.user_agent.type,
					string: profile.user_agent.string
				}
			}

		} catch (error) {
			console.log(error)
			console.log('Profile could not log in')
			await browser.close()
			return {
				status: 'failed'
			}
		}
	} catch (error) {
		console.log(error)
	}

}

async function amazonBrowser(profile) {
	//console.log(profile)
	if (typeof profile.domain === 'undefined') {
		profile.domain = 'com';
	}
	if (profile.generate == true) {
		try {
			generateAmazonAccount(profile)
			return {
				status: 'success'
			}
		} catch (error) {
			console.log(error)
		}
	} else {
		task_headlessStatus = true

		default_timeout = 10000 // 10 second timeout
		try {
			try {
				var args = [];
				var proxySplit = profile.proxy.split(':');
				if (proxySplit.length > 1) {
					args.push(`--proxy-server=${proxySplit[0]}:${proxySplit[1]}`)
				}
				var browser = await puppeteer.launch({
					executablePath: getChrome.path,
					headless: false,
					args: args


				});
				var page = await browser.newPage();
				if (proxySplit.length == 4) {
					await page.authenticate({
						username: proxySplit[2],
						password: proxySplit[3]
					})
				}
				await page.evaluateOnNewDocument(() => {
					Object.defineProperty(navigator, 'webdriver', {
						get: () => false,
					});
				});

				await page.evaluateOnNewDocument(() => {
					const originalQuery = window.navigator.permissions.query;
					return window.navigator.permissions.query = (parameters) => (
						parameters.name === 'notifications' ?
						Promise.resolve({
							state: Notification.permission
						}) :
						originalQuery(parameters)
					);
				});
			} catch (error) {
				console.log(error)
				return {
					status: 'failed-browser'
				}
			}


			try {
				await useAmazon_cookies(page, profile)
			} catch (error) {
				console.log(error)
				return {
					status: 'failed-cookies'
				}
			}


			// console.log('Profile proxy: ' + profile.proxy)
			// // }
			// try {
			//     if (!profile.proxy || profile.proxy == 'local') {
			//         console.log('Using local profile: ' + profile.proxy)
			//         profile.proxy = 'local'
			//     } else {
			//         if (profile.proxy.indexOf('//') != -1) {
			//             console.log('Profile using existing proxy: ' + profile.proxy)
			//             await useProxy(page, profile.proxy);
			//         } else if (profile.proxy.indexOf('//') == -1) {
			//             console.log('Converting Proxy: ' + profile.proxy)
			//             proxy = convertProxy(profile.proxy)
			//             console.log('Converted Proxy: ' + proxy)
			//             // await useProxy(page, proxy);
			//         }
			//     }
			// } catch (error) {
			//     console.log(error)
			// }

			console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
			if (profile.user_agent.type == 'Desktop') {
				profile.user_agent.type = 'desktop'
			} else if (profile.user_agent.type == 'Mobile') {
				profile.user_agent.type = 'mobile'
			}

			if (profile.user_agent.type === 'mobile') {
				await page.setUserAgent(profile.user_agent.string);
				userAgentChromeVers = profile.user_agent.string.substr(profile.user_agent.string.indexOf('Chrome/') + 7, 2)
				await page.setExtraHTTPHeaders({
					'sec-ch-ua': `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`,
					'sec-ch-ua-mobile': `?1`
				})
			} else {
				await page.setUserAgent(profile.user_agent.string);
				userAgentChromeVers = profile.user_agent.string.substr(profile.user_agent.string.indexOf('Chrome/') + 7, 2)
				await page.setExtraHTTPHeaders({
					'sec-ch-ua': `"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"`,
					'sec-ch-ua-mobile': `?0`
				})
			}

			solveCaptcha(page)
			console.log(`https://www.amazon.${profile.domain}/gp/your-account/order-history?ref_=nav_cart`)
			await page.goto(`https://www.amazon.${profile.domain}/gp/your-account/order-history?ref_=nav_cart`);
			return {
				status: 'success',
			}
		} catch (error) {
			console.log(error)
			if (error.message.indexOf("ERR_PROXY") !== -1) {
				console.log("Dead proxy")
				return {
					status: "bad-proxy"
				}
			}
			console.log('Profile Browser Failed')
			await browser.close()
			return {
				status: 'failed'
			}
		}
	}

}


async function useAmazon_cookies(page, profile) {
	if (profile.cookiesObject) {
		cookiesArr = JSON.parse(profile.cookiesObject);
		if (!profile.domain) {
			profile.domain = 'com'
		}
		if (cookiesArr.length == 0) {
			console.log('No login cookies found')
			profile.cookies_used_successfully = 'Logged Out'
			return {
				status: 'failed'
			}
		}
		for (let cookie of cookiesArr) {
			try {
				await page.setCookie({
					url: `http://www.amazon.${profile.domain}`,
					name: cookie.name,
					value: cookie.value
				});
			} catch (err) {
				console.log(err);
			}
		}
		console.log('Session has been loaded in the browser')
		profile.cookies_used_successfully = 'Logged In'
		return {
			status: 'success'
		}
	} else {
		return {
			status: 'failed'
		}

	}
}

async function clearCart(profile) {
	try {
		var proxy = "";

		if (profile.proxy == null || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {} else if (profile.proxy.indexOf('http') == -1) {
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
		var client = await createClient(proxy);

		var response = await client.request({
			url: `https://www.amazon.${profile.domain}/gp/cart/view.html?ref_=nav_cart`,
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
					"body": `submit.delete.C${itemIdArr[i]}=1&encodedOffering=${encodedOfferingsArr[i]}&requestID=${requestID}&timeStamp=${timeStamp}&token=${token}&pageAction=delete-active&actionItemID=C${itemIdArr[i]}&actionType=delete`,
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
		return {
			status: 'error'
		}
	};
}
