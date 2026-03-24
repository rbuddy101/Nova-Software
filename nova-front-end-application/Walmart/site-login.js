const bytenode = require('bytenode');
const v8 = require('v8');
const fetch = require('node-fetch');
const fs = require('fs');
const cheerio = require('cheerio');
const UserAgent = require('user-agents');
// Save Session Cookies
const puppeteer = require('puppeteer-extra');

// add stealth plugin and use defaults (all evasion techniques)
const StealthPlugin = require('puppeteer-extra-plugin-stealth')
puppeteer.use(StealthPlugin())

const {
    convertProxy
} = require('./taskFunctions');


module.exports = {
    walmartLogin,
    walmartBrowser,
    generateWalmartAccount
}

const timer = function(ms){return new Promise(function(res){setTimeout(res, ms);})}

const getChrome = require('../get-chrome');
const { getSecChUa } = require('../functions/functions');

async function walmartLogin(profile) {
    


    task_headlessStatus = true

    default_timeout = 10000 // 10 second timeout
    try {
        try {
            var args = [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--window-size=1000,600",
                "--disable-web-security"
            ];
            var proxySplit = profile.proxy.split(':');
            if(proxySplit.length > 1){
                args.push(`--proxy-server=${proxySplit[0]}:${proxySplit[1]}`)
            }
            var browser = await puppeteer.launch({
                executablePath: getChrome.path,
                headless: false,
                args: args,
                defaultViewport: null

            });
            var page = await browser.newPage();
            if(proxySplit.length == 4){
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
        //             profile.proxy = convertProxy(profile.proxy)
        //             console.log('Converted Proxy: ' + profile.proxy)
        //             await useProxy(page, profile.proxy);
        //         }
        //     }
        // } catch (error) {
        //     console.log(error)
        // }
        let email_selector = '#email'
        let password_selector = '#password'
        console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
        if (profile.user_agent.type == 'Desktop') {
            profile.user_agent.type = 'desktop'

        } else if (profile.user_agent.type == 'Mobile') {
            email_selector = '#ap_email_login' //not confirmed
            profile.user_agent.type = 'mobile'
        }
        let userAgent = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.5005.63 Safari/537.36`
        await page.setUserAgent(userAgent);
        try {
            console.log(getSecChUa())
            await page.setExtraHTTPHeaders({
                "sec-ch-ua": getSecChUa(),
                "service-worker-navigation-preload": "true"
            })
            await page.goto('https://www.walmart.com/account/login?ref=domain', {waitUntil: "domcontentloaded"});
            await page.waitForSelector('button[type="submit"]');
            await page.waitForSelector("input[type='email']");
            await timer(300)
            await page.type("input[type='email']", profile.email)
            await timer(300)

            if(!(await page.$("#password")) && (await page.$("#sign-in-password-no-otp"))){ //if password not showing
                console.log('here')
                await page.keyboard.press('Enter');
                await timer(1000)
                await page.type("#sign-in-password-no-otp", profile.password);
            } else if((await page.$("#password"))){
                await page.waitForSelector("#password");
                await page.type("#password", profile.password);
            }
            await timer(300)
            await page.keyboard.press('Enter');
            await page.waitForNavigation({ waitUntil: 'networkidle2' });
        } catch (error) {
            if (error.message.indexOf("ERR_PROXY") !== -1) {
                console.log("Dead proxy")
            return {status: "bad-proxy"}
            } else {
                return {status: "failed"}
            }
        }
        console.log('found selector');

        profile.cookiesObject = await page.cookies()
        profile.cookieString = ''
        profile.sid = ''
        for (i = 0; i < profile.cookiesObject.length; i++) {
            if (profile.sid == '' && profile.cookiesObject[i].name == 'session-id') {
                profile.sid = profile.cookiesObject[i].value
            }
            profile.cookieString = profile.cookieString + profile.cookiesObject[i].name + '=' + profile.cookiesObject[i].value + '; '
        }
        let current_status = 'success'
        
        console.log('Session has been saved');
        await browser.close()
        return {
            status: current_status,
            cookie: profile.cookiesObject,
            cookieString: profile.cookieString.trim(),
            sid: profile.sid,
            proxy: profile.proxy,
            type: profile.type,
            user_agent: userAgent
        }

    } catch (error) {
        if (error.message.indexOf("ERR_PROXY") !== -1) {
            console.log("Dead proxy")
        return {status: "bad-proxy"}
        }
        console.log(error)
        console.log('Profile could not log in')
        await browser.close()
        return {
            status: 'failed'
        }
    }
}

async function useWalmart_cookies(page, profile) {
    cookiesArr = profile.cookiesObject;
    if (cookiesArr.length !== 0) {
        for (let cookie of cookiesArr) {
            await page.setCookie(cookie)
        }
        console.log('Session has been loaded in the browser')
        profile.cookies_used_successfully = 'Logged In'
        return {
            status: 'success'
        }
    } else {
        console.log('No login cookies found')
        profile.cookies_used_successfully = 'Logged Out'
        return {
            status: 'failed'
        }
    }

}

async function generateWalmartAccount(profile) {
    try {


        default_timeout = 10000 // 10 second timeout
        try {
            try {
                var args = [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--window-size=1000,600"
                ];
                var proxySplit = profile.proxy.split(':');
                if(proxySplit.length > 1){
                    args.push(`--proxy-server=${proxySplit[0]}:${proxySplit[1]}`)
                }
                var browser = await puppeteer.launch({
                    executablePath: getChrome.path,
                    headless: false,
                    args: args,
                    defaultViewport: null

                });
                var page = await browser.newPage();
                if(proxySplit.length == 4){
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
            //             profile.proxy = convertProxy(profile.proxy)
            //             console.log('Converted Proxy: ' + profile.proxy)
            //             await useProxy(page, profile.proxy);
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

            let userAgent = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.5005.63 Safari/537.36`;
            await page.setUserAgent(userAgent);
            try {getSecChUa()
                await page.setExtraHTTPHeaders({
                    "sec-ch-ua": getSecChUa(),
                    "service-worker-navigation-preload": "true"
                })
                await page.goto('https://www.amazon.com/account');
                await page.waitForSelector("#createAccountSubmit");
                await timer(100)
                await page.click('#createAccountSubmit')
                await timer(100)
                await page.waitForSelector("#ap_email");
                await timer(100)
                await page.type('#ap_email', profile.email)
                await timer(100)
                await page.waitForSelector("#ap_password");
                await page.type('#ap_password', profile.password)
                await timer(100)
                await page.type('#ap_password_check', profile.password)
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
                user_agent: userAgent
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

async function walmartBrowser(profile) {
    //console.log(profile)
    if (profile.generate == true) {
        try {
            generateWalmartAccount(profile)
            return { status: 'success'}
        } catch (error) {
            console.log(error)
        }
    } else {
        task_headlessStatus = true

        default_timeout = 10000 // 10 second timeout
        try {
            try {
                var args = [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--window-size=1000,600",
                    "--disable-web-security"
                ];
                var proxySplit = profile.proxy.split(':');
                if(proxySplit.length > 1){
                    args.push(`--proxy-server=${proxySplit[0]}:${proxySplit[1]}`)
                }
                var browser = await puppeteer.launch({
                    executablePath: getChrome.path,
                    headless: false,
                    args: args,
                    defaultViewport: null

                });
                var page = await browser.newPage();
                if(proxySplit.length == 4){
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


            try {
                await useWalmart_cookies(page, profile)
            } catch (error) {
                console.log(error)
                return {
                    status: 'failed-cookies'
                }
            }


            // console.log('Profile proxy: ' + profile.proxy)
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
            //             profile.proxy = convertProxy(profile.proxy)
            //             await useProxy(page, profile.proxy);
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

        let userAgent = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/102.0.5005.63 Safari/537.36`
        await page.setUserAgent(userAgent);getSecChUa()
        await page.setExtraHTTPHeaders({
            "sec-ch-ua": getSecChUa(),
            "service-worker-navigation-preload": "true"
        })

            await page.goto('https://www.walmart.com/account/wmpurchasehistory');
            return {
                status: 'success',
            }

        } catch (error) {
            console.log(error)
            if (error.message.indexOf("ERR_PROXY") !== -1) {
                console.log("Dead proxy")
            return {status: "bad-proxy"}
            }
            console.log('Profile Browser Failed')
            await browser.close()
            return {
                status: 'failed'
            }
        }
    }

}