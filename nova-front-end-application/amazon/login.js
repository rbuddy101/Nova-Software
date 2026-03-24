const bytenode = require('bytenode');
const fs = require('fs');
const v8 = require('v8');
const {
	createClient,
	getHtmlValue,
	randUserAgent,
	getNewHeaders,
	timer,
	convertProxy,
	bt
} = require('../functions/functions');
const axios = require('axios-https-proxy-fix');
const CookieJar = require('../tls/jar')


module.exports =  class AmazonLogin {
    constructor(profile) {
		this.email = profile.email;
		this.password = profile.password;
		this.proxy = profile.proxy;
		this.userAgent = randUserAgent('desktop');
		this.jar = new CookieJar();
		this.signinurl = profile.signinurl;
		this.domain = profile.domain;
	}
	async Initialize(){
		this.client = await createClient();
		// this.client.changeProxy('http://localhost:8888'); //TODO: remove
		if (this.proxy !== '' && this.proxy !== 'local' && this.proxy?.toLowerCase() !== 'local ip') {
			await this.client.changeProxy(convertProxy(this.proxy));
		}
	}
	async Login(){
		var md1 = await this.#AmzMd1();
		if(!md1.success){
			return {success:false, msg: 'md1 failed'};
		}
		
		this.md1email = md1.email;
		this.md1password = md1.password;

		var loginPage = await this.#GetLoginPage();
		if (!loginPage.success) {
			return {success:false, msg: 'login page failed'};
		}

		var email = await this.#PostEmail({
			appActionToken: getHtmlValue(loginPage.body, "appActionToken"),
			openID: getHtmlValue(loginPage.body, "openid.return_to"),
			prevRID: getHtmlValue(loginPage.body, "prevRID"),
			workflowState: getHtmlValue(loginPage.body, "workflowState")
		});
		if (!email.success) {
			return {success: false, msg: 'email post failed'};
		}
		var emailCook = this.jar.getCookieStringSync()
		var passData = {
			appActionToken: getHtmlValue(email.body, "appActionToken"),
			openID: getHtmlValue(email.body, "openid.return_to"),
			prevRID: getHtmlValue(email.body, "prevRID"),
			workflowState: getHtmlValue(email.body, "workflowState")
		}
		var pass = await this.#PostPass(passData);
		var captchaMaxAttempts = 0;
		do{
			if (!pass.success) {
				if(pass.captcha){
					console.log('attempting captcha solve on login')
					var capVal = await this.#solveCaptcha(pass.captcha);
					passData.sid = bt(pass.req.body, "ue_sid = '","'");
					passData.capVal = capVal;
					
					passData.appActionToken = getHtmlValue(pass.req.body, "appActionToken"),
					passData.openID = getHtmlValue(pass.req.body, "openid.return_to"),
					passData.prevRID = getHtmlValue(pass.req.body, "prevRID"),
					passData.workflowState = getHtmlValue(pass.req.body, "workflowState")

					pass = await this.#PostPass(passData);
				}else{
					console.log('login failed')
					return {success: false, msg: 'pass post failed'};
				}
			}
		}while(pass.captcha && captchaMaxAttempts++ < 7)

		if(!pass.success){
			console.log('login failed2')
			return {success: false, msg: 'pass post failed'};
		}

		var twofa = this.#is2faPage(pass.req);
		
		var reqCheck = pass;
		if (twofa) {
			console.log("2fa page")
			for(var i = 0; i < 6 && twofa; i++){
				var req2faUrl = reqCheck.req.headers.headers["location"][0];
				var req2faPage = await this.#Get2faPage(req2faUrl);
				if(!req2faPage.success){
					console.log('2fa page failed');
					return {success: false, msg: 'Failed to verify 2fa'};
				}

				passData.newSignInUrl = getHtmlValue(req2faPage.body, "openid.return_to").replace(/&amp;/g, '&');
				console.log(passData.newSignInUrl);

				await timer(((++i) * 8000));
				reqCheck = await this.#PostPass(passData, emailCook);
				var captchaAttempts = 0;

				do{
					if(reqCheck.captcha){
						console.log('attempting captcha solve on login')
						var capVal = await this.#solveCaptcha(pass.captcha);
						console.log("sid2: " + passData.sid)
						if(!capVal.success){
							console.log("Returning no capval sucess")
							return {success: false, msg: capVal.msg};
						}
						passData.capVal = capVal.val;
					
						passData.appActionToken = getHtmlValue(pass.req.body, "appActionToken"),
						passData.openID = getHtmlValue(pass.req.body, "openid.return_to"),
						passData.prevRID = getHtmlValue(pass.req.body, "prevRID"),
						passData.workflowState = getHtmlValue(pass.req.body, "workflowState")

						pass = await this.#PostPass(passData);
					}else{
						console.log("Retrying no reqCheck sucess")
						//return {success: false, msg: 'pass post failed'};
					}

					twofa = this.#is2faPage(reqCheck.req);
				} while (pass.captcha && captchaAttempts++ < 7 && !pass.req.body().includes("characters as they are given"));
			}
			if (twofa) {
				return {success: false, msg: 'Failed to verify 2fa'};
			}
			if(!pass.success){
				console.log("Returning no pass sucess")
				return {success: false, msg: 'pass post failed'};
			}
		}

		var loggedIn = this.#isLoggedIn(reqCheck.req);
		if(!loggedIn){
			return {
				success: false,
				status: "failed"
			}
		}
		
		var reqPayment = await this.#GetPage(`https://www.amazon.${this.domain}/cpe/yourpayments/settings/manageoneclick?ref_=v1c_title`);
		var addressID = this.#getAddressId(reqPayment);
		if(!addressID.success){
			return {
				success: false,
				status: "failed to get address id"
			}
		}
		var reqOneClick = await this.#PostOneClick(reqPayment.body)
		if (!reqOneClick.success) {
			return {
				success: false,
				status: "failed to post one click"
			}
		}
		return {
			success: true,
			cookieString: this.jar.getCookieStringSync(),
			sid: this.jar.getCookieStringSync().match(/session-id=([0-9-]+)/ || [])[1],
			cookie: JSON.stringify(this.jar.getCookiesObject()),
			status: 'success',
			addressID: addressID.val,
			csrf: addressID.token,
			type: addressID.type,
			user_agent: randUserAgent(),
			proxy: this.proxy,
			status: "success"
		}
	}
	async #GetLoginPage(){
		var headers = getNewHeaders([
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9,la;q=0.8"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-dest", "document"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["referer", "https://www.amazon.com/"],
			['user-agent', this.userAgent],
			["origin", "www.amazon.com"],
		])
		var req = await this.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: this.signinurl,
			method: "GET",
			headers: headers,
			jar: this.jar
		})
		if (req.statusCode != 200 || !req.body.includes('auth-validate-form')) {
			return {success: false}
		}
		return {success: true, body: req.body}
	}
	async #PostEmail(data){
		var headers = getNewHeaders([
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9,la;q=0.8"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-dest", "document"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["referer", `https://www.amazon.${this.domain}/ap/signin`],
			['user-agent', this.userAgent], 
			["origin", `www.amazon.${this.domain}`],
		]);
		var body = {
			"appActionToken": data.appActionToken,
			"appAction": "SIGNIN_PWD_COLLECT",
			"subPageType": "SignInClaimCollect",
			"openid.return_to": data.openID,
			"prevRID": data.prevRID,
			"workflowState": data.workflowState,
			"email": this.email,
			"password": "",
			"create": "0",
			"metadata1": this.md1email,
		}
		var req = await this.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.amazon.${this.domain}/ap/signin`,
			method: "POST",
			headers: headers,
			form: body,
			jar: this.jar
		})
		if(req.statusCode != 200 || !req.body.includes(this.email)){
			return {success: false}
		}
		return {success: true, body: req.body}
	}
	async #PostPass(data, cook = "") {
		var reqUrl = `https://www.amazon.${this.domain}/ap/signin`;
		if(data.newSignInUrl){
			reqUrl = data.newSignInUrl;
		}
		else if(data.sid){
			reqUrl += `/${data.sid}`;
		}
		var headers = getNewHeaders([
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9,la;q=0.8"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-dest", "document"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["referer", `https://www.amazon.${this.domain}/ap/signin`],
			["origin", `www.amazon.${this.domain}`],
			['user-agent', this.userAgent]
		]);
		if(cook != "" ){
			headers.push(["cookie", cook])
			console.log("cooook")
		}
		var body = {
			"appActionToken": data.appActionToken,
			"appAction": "SIGNIN_PWD_COLLECT",
			"metadata1": this.md1password,
			"openid.return_to": data.openID,
			"prevRID": data.prevRID,
			"workflowState": data.workflowState,
			"email": this.email,
			"password": this.password,
			"encryptedPasswordExpected": "",
			"rememberMe": "true",
		}
		if(data.capVal){
			body.guess = data.capVal.val;
			body.use_image_captcha = "true";
			body.use_audio_captcha = "false";
		}
		var dat = {
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: reqUrl,
			method: "POST",
			headers: headers,
			form: body,
			followRedirects: false,
		}
		if(cook == ""){
			dat.jar  = this.jar
		}
		var req = await this.client.request(dat)
		fs.writeFile('./test.html', req.body, function(){})
		
		if (req.statusCode == 200){
			var capURL = this.#getCaptchaUrl(req.body, 'auth-captcha-image');
			if(capURL != ''){
				return {
					success: false,
					captcha: capURL,
					req: req
				}
			}
		}
		if (req.statusCode != 200 && req.statusCode != 302) {
			return {
				success: false
			}
		}
		return {
			success: true, req: req
		}
	}
	async #PostOneClick(data) {
		var headers = getNewHeaders([
			["accept", "application/json, text/javascript, */*; q=0.01"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9,la;q=0.8"],
			["sec-fetch-mode", "cors"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-dest", "empty"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["referer", `https://www.amazon.${this.domain}/cpe/yourpayments/settings/manageoneclick?ref_=v1c_title`],
			["origin", `www.amazon.${this.domain}`],
			['user-agent', this.userAgent],
			['x-requested-with', 'XMLHttpRequest']
		]);
		var customerID = bt(data, `customerID":"`, `"`);
		var body = {
			"ppw-jsEnabled": "true",
			"ppw-ubid": bt(data, `browserUbid":"`, `"}`),
			"ppw-isOneClickEnabled": "true",
			"ppw-widgetEvent": "UpdateBrowserOneClickStatusEvent",
			"ppw-widgetState": getHtmlValue(data, "ppw-widgetState"),
		}
		var dat = {
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: `https://www.amazon.${this.domain}/payments-portal/data/widgets2/v1/customer/${customerID}/continueWidget`,
			method: "POST",
			headers: headers,
			form: body,
			jar: this.jar
		}

		var req = await this.client.request(dat)
		return {
			success: req.statusCode == 200,
			req: req
		}
	}
	async #AmzMd1(attempt_count) {
		if(!attempt_count){
			attempt_count = 0;
		}else if(attempt_count > 5){
			return {
				success: false,
				error: "md1 failed"
			}
		}
	
		var apiKey = process.env.BOTBYPASS_API_KEY || ''
		var url = `https://botbypass.com/metadata_api?email=${this.email}&passwordLength=${this.password.length}&apiKey=${apiKey}&location=${this.signinurl}`
	
		var headers = [
			["accept", "*/*"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9"],
			["content-type", "application/x-www-form-urlencoded"],
		]
		var req = await this.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: url,
			method: "POST",
			headers: headers,
		})
		if (req.statusCode != 200 && req.statusCode != 502) {
			return {
				success: false
			}
		}
		if(req.statusCode == 502){
			await timer(2000 * attempt_count++);
			return this.#AmzMd1(attempt_count);
		}
		try {
			var json = JSON.parse(req.body)

			if (!json.metadata1.email || !json.metadata1.password) {
				return {
					success: false,
					error: "invalid credentials"
				}
			}
			return {
				success: true,
				email: json.metadata1.email,
				password: json.metadata1.password
			}
		} catch (error) {
			return {
				success: false,
				error: error
			}
		}
	}
	async #Get2faPage(url){
		var headers = getNewHeaders([
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9,la;q=0.8"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-dest", "document"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["referer", `https://www.amazon.${this.domain}/ap/signin`],
			['user-agent', this.userAgent],
			["origin", `www.amazon.${this.domain}`],
		])
		
		var req = await this.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: url,
			method: "GET",
			headers: headers,
			jar: this.jar,
			followRedirects: true
			
		})
		if (req.statusCode != 200) {
			return {success: false}
		}
		return {success: true, body: req.body}
	}
	async #GetPage(url){
		var headers = getNewHeaders([
			["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
			["accept-encoding", "gzip, deflate, br"],
			["accept-language", "en-US,en;q=0.9,la;q=0.8"],
			["sec-fetch-mode", "navigate"],
			["sec-fetch-site", "same-origin"],
			["sec-fetch-dest", "document"],
			["sec-fetch-user", "?1"],
			["upgrade-insecure-requests", "1"],
			["referer", "https://www.amazon.com/"],
			['user-agent', this.userAgent],
			["origin", "www.amazon.com"],
		])
		
		var req = await this.client.request({
			pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
			url: url,
			method: "GET",
			headers: headers,
			jar: this.jar,
			followRedirects: true
		})
		if (req.statusCode != 200) {
			return {success: false}
		}
		return {success: true, body: req.body}
	}
	async #solveCaptcha(url){
		try {
			try {
				var res = await axios.request({
					"url": url,
					'headers': {
						"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
						"accept-language": "en-US,en;q=0.9",
						"cache-control": "max-age=0",
						"sec-ch-ua": "\" Not;A Brand\";v=\"99\", \"Google Chrome\";v=\"101\", \"Chromium\";v=\"101\"",
						"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.5005.63 Safari/537.36",
						"sec-ch-ua-mobile": "?0",
						"sec-ch-ua-platform": "\"Windows\"",
						"sec-fetch-dest": "document",
						"sec-fetch-mode": "navigate",
						"sec-fetch-site": "none",
						"sec-fetch-user": "?1",
						"upgrade-insecure-requests": "1"
					},
					"data": null,
					"method": "GET",
					responseType: 'arraybuffer'
				})
			} catch (error) {
				console.log("captcha error", error)
			}
		
			var capres = await axios.request({
				"url": process.env.AMAZON_CAPTCHA_SOLVER_URL || "http://127.0.0.1:3000/api/solveamzcap",
				'headers': {
					'authorization': process.env.AMAZON_CAPTCHA_SOLVER_TOKEN || 'REDACTED',
					'Content-Type': 'application/x-www-form-urlencoded'
				},
				"data": "base64=" + encodeURIComponent(Buffer.from(res.data, 'binary').toString('base64')),
				"method": "POST"
			})
			var answer = capres.data.data
			return {
				success: true,
				val: answer
			}
		} catch (error) {
			console.log(error);
			console.log(error.response)
			return {
				success: false,
				msg: error.message
			}
		}
	}
	#getCaptchaUrl (body, name){
		var exp0 = new RegExp(`src=\"(https://opfcaptcha-prod.s3.amazonaws.com(.*?))\"`)
		var exp1 = new RegExp(`${name}\"(\\s+)src=\"(.*?)\"`)
		var exp2 = new RegExp(`src=\"(.*?)\"(\\s+)id=\"${name}\"`)
		var exp3 = new RegExp(`${name}\'(\\s+)src=\'(.*?)\'`)
		var exp4 = new RegExp(`${name}\"(.*?)src=\"(.*?)\"`)

		var m0 = exp0.exec(body)
		var m1 = exp1.exec(body)
		var m2 = exp2.exec(body)
		var m3 = exp3.exec(body)
		var m4 = exp4.exec(body)

		// console.log(name,m1, m2, m3, m4)
		if (m0 && m0.length > 0)
			return m0[1].replace(/&amp;/g, "&")
		if (m1 && m1.length > 0)
			return m1[2].replace(/&amp;/g, "&")
		else if (m2 && m2.length > 0)
			return m2[1].replace(/&amp;/g, "&")
		else if (m3 && m3.length > 0)
			return m3[2].replace(/&amp;/g, "&")
		else if (m4 && m4.length > 0)
			return m4[2].replace(/&amp;/g, "&")
		return ""
	}
	#is2faPage(req) {
		if(req.headers.headers["location"]){
			return req.headers.headers["location"][0].includes("/ap/challenge")
		}else{
			return false;
		}
	}
	#isLoggedIn(reqCheck) {
		if(reqCheck.headers.headers["location"]){
			return !reqCheck.headers.headers["location"][0].includes("/signin") && !reqCheck.body.includes("is incorrect")
		}else{
			return true;
		}
	}
	#getAddressId(req){
		if(!req.success){
			return {success: false, msg: 'Failed to get home page'};
		}
		var addressID = getHtmlValue(req.body, 'unifiedLocation1ClickAddress');
		var token = getHtmlValue(req.body, 'token');
		var type = req.body.includes('a-switch-control') ? 'Normal' : 'Business /Teen';
		if(addressID == "" || addressID == "add-new"){
			return {success: false, msg: 'Failed to get address ID'};
		}
		return {success: true, val: addressID, token: token, type: type};
	}
}
