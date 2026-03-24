try {

const bytenode = require('bytenode');
const v8 = require('v8');
const {profile} = require("console");
const {ipcRenderer, BrowserWindowProxy} = require("electron");

const {showModal} = require("./tasks");
const {
	timer
} = require('../../functions/functions');
const UserAgent = require('user-agents');
let profileObj = {};

let thisprofile = this;
//defines structure of profile object
class NovaProfile {
    constructor(profile, tasker) {
        this.index = profile.index;
        this.id = profile.id;
        this.type = profile.type || 'Normal';
        this.module = profile.module;
        this.first_name = profile.first_name;
        this.last_name = profile.last_name;
        this.street = profile.street || 'default';
        this.unit = profile.unit || 'default';
        this.state = profile.state || 'default';
        this.zip = profile.zip || 'default';
        this.module_compatibility = profile.module;
        this.status = profile.status || 'idle';
        this.profile_picture = profile.image;
        this.card_type = profile.card_type || 'default';
        this.card_number = profile.card_number || 'default';
        this.card_security = profile.card_security || 'default';
        this.card_expiration = profile.card_expiration || 'default';
        this.card_exp_mm = profile.card_exp_mm || 'default';
        this.card_exp_yy = profile.card_exp_yy || 'default';
        this.phone = profile.phone || 'default';
        this.city = profile.city || 'default';
        this.email = profile.email;
        this.shipping_email = profile.shipping_email;
        this.password = profile.password;
        this.proxy = profile.proxy || 'Local IP';
        this.user_agent = profile.user_agent || {
            type: 'Desktop',
            string: 'none'
        };
        this.active = profile.active || false;
        this.cookies_saved = profile.cookies_saved || false;
        this.domain = profile.domain || 'com';
        this.cookies_used_successfully = profile.cookies_used_successfully || 'default';
        this.cookiesObject = profile.cookiesObject || 'default';
        this.cookieString = profile.cookieString;
        this.csrf = profile.csrf;
        this.sid = profile.sid;
        this.addressID = profile.addressID;
        this.tasker = tasker;
    }
    delete(isAll) {
        let thisNovaProfile = this;
        // handles deletion of dom, memory storage and permanent storage of profiles
        // first, delete it from the backend
        let question = {
            title: `Are you sure you want to delete ${this.email}'s profile?`,
            message: "You will have to stop and remove any tasks currrently using this profile manua" +
                    "lly."
        }
        if(isAll){
            document.logger('deleting profile ' + thisNovaProfile.id);
                    thisNovaProfile
                        .tasker
                        .deleteProfile(thisNovaProfile.id);
                    let profile_object_index = nova_profiles.indexOf(thisNovaProfile.id);
                    nova_profiles.splice(profile_object_index, 1);
                    let profile_id = thisNovaProfile.id;
                    $(`#profile-${profile_id}`).fadeOut('fast', function () {
                        $(`#profile-${profile_id}`).remove();
                    });
                    return;
        }
        ipcRenderer
            .invoke('nova-choice', JSON.stringify(question))
            .then(function (results) {
                if (results === true) {
                    // if backend deletion succeeded, delete temp array entry as well as dom element
                    // and permanent session storage
                    document.logger('deleting profile ' + thisNovaProfile.id);
                    thisNovaProfile
                        .tasker
                        .deleteProfile(thisNovaProfile.id);
                    let profile_object_index = nova_profiles.indexOf(thisNovaProfile.id);
                    nova_profiles.splice(profile_object_index, 1);
                    let profile_id = thisNovaProfile.id;
                    $(`#profile-${profile_id}`).fadeOut('fast', function () {
                        $(`#profile-${profile_id}`).remove();
                        document.playDeleteSound();
                    });
                } else {
                    document.logger('canceled profile deletion')
                }
            })
    }
    edit() {
        let thisNovaProfile = this;
        this
            .tasker
            .showModal();
        // document.logger(this.tasker.storage);
        profileObj = this
            .tasker
            .search(this.index, this.tasker.storage);
        switch (profileObj.module) {
            case 'amazonca':
            case 'amazonuk':
            case 'amazonjp':
            case 'amazonit':
            case 'Amazon':
                $('.billing-profile').addClass('hidden');
                $('.account-form').removeClass('hidden');
                $('.form-sections').css({'gap': '0'});
                $('#profile-sites-module').val(profileObj.module);
                $('#profile-account').val(profileObj.email); //change this from email to account field at some point
                $('#profile-password').val(profileObj.password);
                $('#profile-proxy').val(profileObj.proxy);
                $(
                    `select[name="user-agent-select"] option[value="${profileObj.user_agent.type}"]`
                ).prop('selected', true);
                $('#new-profile-submit').text('Update Profile');
                $('#copy-cloud-info').show();
                $('#cloud-info').val(
                    `${profileObj.cookieString}addressID=${profileObj.addressID};secret=${profileObj.type == "Normal"};`
                );
                break;
            case 'Walmart':
                $('.billing-profile').removeClass('hidden');
                $('.account-form').removeClass('hidden');
                $('.form-sections').css({'gap': '14px'});
                $('#profile-sites-module').val(profileObj.module);
                $('#profile-first-name').val(profileObj.first_name);
                $('#profile-last-name').val(profileObj.last_name);
                $('#profile-email').val(profileObj.shipping_email);
                $('#profile-account').val(profileObj.email);
                $('#profile-phone').val(profileObj.phone);
                $('#profile-password').val(profileObj.password);
                $('#profile-city').val(profileObj.city);
                $('#profile-street').val(profileObj.street);
                $('#profile-unit').val(profileObj.unit);
                $('#profile-state').val(profileObj.state);
                $('#profile-zip').val(profileObj.zip);
                $('#profile-card-type').val(profileObj.card_type);
                $('#profile-card-number').val(profileObj.card_number);
                $('#profile-card-expiration').val(`${profileObj.card_expiration.substr(0,2)}/${profileObj.card_expiration.substr(2,2)}`);
                $('#profile-card-security').val(profileObj.card_security);
                $('#profile-proxy').val(profileObj.proxy);
                $('#new-profile-submit').text('Update Profile');
                break;
        }
        $('#copy-cloud-info').click(function (e) {
            function copyToClipboard(text) {

                var textArea = document.createElement("textarea");
                textArea.value = text;
                document
                    .body
                    .appendChild(textArea);

                textArea.select();

                try {
                    var successful = document.execCommand('copy');
                    var msg = successful
                        ? 'successful'
                        : 'unsuccessful';

                    $('#copy-cloud-info').fadeOut(300);
                    $('#copy-cloud-info').fadeIn(300)
                } catch (err) {
                    ipcRenderer.invoke(
                        'nova-message',
                        JSON.stringify({title: 'Cloud Info', body: 'Error copying info for cloud.'})
                    )
                }

                document
                    .body
                    .removeChild(textArea);
            }
            var clipboardText = "";

            clipboardText = $('#cloud-info').val();
            copyToClipboard(clipboardText);
        })
        document.logger("editing profile: " + profileObj.email)
        $('#new-profile-submit').click(function (e) {
            if ($('#new-profile-submit').text() == 'Update Profile') {
                profileObj.user_agent.type = $(
                    'select[name="user-agent-select"] option:selected'
                ).val()
                profileObj.user_agent.string = new UserAgent([
                    /Chrome\/9/,
                    {
                        deviceCategory: profileObj.user_agent.type.toLowerCase()
                    }
                ]).toString()
                profileObj.email = $('#profile-account').val();
                profileObj.password = $('#profile-password').val();
                profileObj.module = $('#profile-sites-module').val();
                profileObj.domain = 'com';
                //set domains
                switch (profileObj.module) {
                    case 'amazonca':
                        profileObj.domain = 'ca';
                        break;
                    case 'amazonuk':
                        profileObj.domain = 'co.uk';
                        break;
                    case 'amazonjp':
                        profileObj.domain = 'co.jp';
                        break;
                    case 'amazonit':
                        profileObj.domain = 'it';
                        break;
                }
                if ($('#profile-proxy').val() == '') {
                    profileObj.proxy = 'Local IP';
                } else {
                    profileObj.proxy = $('#profile-proxy').val();
                }
                $(`#profile-${profileObj.id} .user-email`).text(profileObj.email);
                $(`#profile-${profileObj.id} .user-proxy`).text(profileObj.proxy);
                $(`#profile-${profileObj.id} .user-device`).text(profileObj.user_agent.type);
                document.novaprofiles[profileObj.id] = new NovaProfile(
                    profileObj,
                    thisNovaProfile.tasker
                );
                $('#new-profile-submit').text('Create Profile');
                var cardExp = $('#profile-card-expiration').val().replace('/','');
                switch (profileObj.module) {
                    case 'Amazon':
                        break;
                    case 'Walmart':
                        profileObj.first_name = $('#profile-first-name').val();
                        profileObj.last_name = $('#profile-last-name').val();
                        profileObj.shipping_email = $('#profile-email').val();
                        profileObj.email = $('#profile-account').val();
                        profileObj.phone = $('#profile-phone').val();
                        profileObj.password = $('#profile-password').val();
                        profileObj.city = $('#profile-city').val();
                        profileObj.street = $('#profile-street').val();
                        profileObj.unit = $('#profile-unit').val();
                        profileObj.state = $('#profile-state').val();
                        profileObj.zip = $('#profile-zip').val();
                        profileObj.card_type = $('#profile-card-type').val();
                        profileObj.card_number = $('#profile-card-number').val();
                        profileObj.card_expiration = cardExp;
                        profileObj.card_exp_mm = cardExp.substr(0,2);
                        profileObj.card_exp_yy = cardExp.substr(2,2);
                        profileObj.card_security = $('#profile-card-security').val();
                        break;
                }
                thisNovaProfile
                    .tasker
                    .save();
            }
            thisNovaProfile
                .tasker
                .hideModal();
        })
        // edit function
    }

    siteLogin(showSuccess = true, visibilityOverride) {
        let thisNovaProfile = this;
        $(
            `#profile-${thisNovaProfile.id} > li > div.top-user-buttons > button.btn.btn-primary.transaction-button.profile-login-button`
        ).fadeOut(500)
        $(
            `#profile-${thisNovaProfile.id} > li > div.top-user-buttons > button.btn.btn-primary.transaction-button.profile-login-button`
        ).fadeIn(300)
        thisNovaProfile.visibleLogin = $(`#visible-login`).val() === 'true';
        if(visibilityOverride == true){
            thisNovaProfile.visibleLogin = true;
        }
        $(`#profile-${this.id} .account-status .second-label`).text('Attempting Login');
        ipcRenderer
            .invoke('siteLogin', JSON.stringify(this))
            .then(function (results) {
                if (results) {
                if (results.status === 'success') {
                    thisNovaProfile.cookiesObject = results.cookie;
                    thisNovaProfile.cookieString = results.cookieString;
                    thisNovaProfile.proxy = results.proxy;
                    thisNovaProfile.sid = results.sid;
                    thisNovaProfile.addressID = results.addressID;
                    thisNovaProfile.type = results.type;
                    thisNovaProfile.csrf = results.csrf;
                    thisNovaProfile.user_agent.string = results.user_agent;
                    let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.type = results.type;
                    object.user_agent.string = results.user_agent;
                    object.cookiesObject = results.cookie;
                    object.cookies_saved = "Logged In";
                    object.cookieString = results.cookieString;
                    object.csrf = results.csrf
                    object.proxy = results.proxy;
                    object.sid = results.sid;
                    object.addressID = results.addressID;
                    thisNovaProfile
                        .tasker
                        .save();
					if(showSuccess){
						let message = {
							title: "Login Success",
							body: (
								"Account: " + thisNovaProfile.email + " Logged In, please make sure you've done" +
								" a test checkout on this profile."
							)
						}
						ipcRenderer.invoke('nova-message', JSON.stringify(message));
					}
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Logged In'
                    )
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).css(
                        'color', "#00ffc4"
                    )
                } else if (results.status === 'failed') {
                    let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.cookies_saved = "Needs Login";
                    thisNovaProfile
                        .tasker
                        .save();
                    if(!thisNovaProfile.visibleLogin && thisNovaProfile.module.toLowerCase().includes("amazon")){
                        let message = {
                            title: "Login Failed",
                            body: (
                                "Account: " + thisNovaProfile.email + " - attempting visible login."
                            )
                        }
                        ipcRenderer.invoke('nova-message', JSON.stringify(message));
                        thisNovaProfile.siteLogin(true, true);
                    }else{
                        let message = {
                            title: "Login Failed",
                            body: (
                                "Account: " + thisNovaProfile.email
                            )
                        }
                        ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    }
                    document.logger('Unsuccessful Login Attempt');
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Bad Info'
                    )
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).css(
                        'color', "red"
                    )
                } else if (results.status === 'failed-browser') {
                    let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.cookies_saved = "Browser Error";
                    thisNovaProfile
                        .tasker
                        .save();
                    let message = {
                        title: "Login Failed",
                        body: (
                            "Account: " + thisNovaProfile.email + " Browser Error, restart the bot. Or rein" +
                            "stall google chrome"
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger('Browser Error');
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Browser Error'
                    )
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).css(
                        'color', "red"
                    )
                    if(!thisNovaProfile.visibleLogin && thisNovaProfile.module.toLowerCase().includes("amazon")){
                        thisNovaProfile.siteLogin(true, true);

                    }
                } else if (results.status === 'bad-proxy') {
                    let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.cookies_saved = "Proxy Error";
                    thisNovaProfile
                        .tasker
                        .save();
                        let message = {
                            title: "Login Failed",
                            body: (
                                `Account: ${thisNovaProfile.email} Proxy Error: with proxy: ${thisNovaProfile.proxy} `
                            )
                        }
                        ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger(`Proxy Error for profile ${thisNovaProfile.email} with proxy: ${thisNovaProfile.proxy}`, "error");
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Proxy Error'
                    )
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).css(
                        "color", "red"
                    )
                }
                else if (results.status === 'captcha') {
                    let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.cookies_saved = "Change Account Proxy";
                    thisNovaProfile
                        .tasker
                        .save();
                    let message = {
                        title: "Login Failed",
                        body: (
                            "Account: " + thisNovaProfile.email + " Captcha shown on test checkout, please " +
                            "change proxy IP. This is a REAL WARNING, please add a proxy if you don't have " +
                            "one."
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger('Change Profile IP!');
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Change IP'
                    )
                } else {
                    let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.cookies_saved = "Browser Error";
                    thisNovaProfile
                        .tasker
                        .save();
                    let message = {
                        title: "Login Failed",
                        body: (
                            "Account: " + thisNovaProfile.email + " Login Error"
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger('Browser Error');
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Browser Error'
                    )
                    if(!thisNovaProfile.visibleLogin && thisNovaProfile.module.toLowerCase().includes("amazon")){
                        thisNovaProfile.siteLogin(true, true);

                    }
                }
            } else {
                let object = thisNovaProfile
                        .tasker
                        .search(thisNovaProfile.index, thisNovaProfile.tasker.storage);
                    object.cookies_saved = "Browser Error";
                    thisNovaProfile
                        .tasker
                        .save();
                    let message = {
                        title: "Login Failed",
                        body: (
                            "Account: " + thisNovaProfile.email + " Login Error"
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger('Browser Error');
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Browser Error'
                    )
                    if(!thisNovaProfile.visibleLogin && thisNovaProfile.module.toLowerCase().includes("amazon")){
                        thisNovaProfile.siteLogin(true, true);

                    }
            }
            })
            .catch(function (err) {
                console.log(err)
            })
        }
    profileBrowser() {
        let thisprofilebrowser = this;
        ipcRenderer
            .invoke('profileBrowser', JSON.stringify(this))
            .then(function (results) {
                if (results.status === 'success') {
                    thisprofilebrowser.generate = false;
                    let object = thisprofilebrowser
                        .tasker
                        .search(thisprofilebrowser.index, thisprofilebrowser.tasker.storage);
                    object.generate = false;
                    thisprofilebrowser
                        .tasker
                        .save();
                    document.logger('Profile Browser opened Successfully');
                } else if (results.status === 'failed-cookies') {
                    let object = thisprofilebrowser
                        .tasker
                        .search(thisprofilebrowser.index, thisprofilebrowser.tasker.storage);
                    object.cookies_saved = "Needs Login";
                    thisprofilebrowser
                        .tasker
                        .save();
                    let message = {
                        title: "Browser Failed",
                        body: (
                            "Account: " + thisprofilebrowser.email + " Has no cookies, you need to login fi" +
                            "rst"
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger('Unsuccessful Login Attempt');
                    $(`#profile-${thisprofilebrowser.id} .account-status .second-label`).text(
                        'Needs Login'
                    )
                } 
                else if (results.status === 'bad-proxy') {
                    let object = thisprofilebrowser
                        .tasker
                        .search(thisprofilebrowser.index, thisprofilebrowser.tasker.storage);
                    object.cookies_saved = "Proxy Error";
                    thisprofilebrowser
                        .tasker
                        .save();
                        let message = {
                            title: "Browser Failed",
                            body: (
                                `Account: ${thisprofilebrowser.email} Proxy Error: with proxy: ${thisprofilebrowser.proxy} `
                            )
                        }
                        ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    document.logger(`Proxy Error for profile ${thisprofilebrowser.email} with proxy: ${thisprofilebrowser.proxy}`, "error");
                    $(`#profile-${thisprofilebrowser.id} .account-status .second-label`).text(
                        'Proxy Error'
                    )
                    $(`#profile-${thisprofilebrowser.id} .account-status .second-label`).css(
                        "color", "red"
                    )
                }
                else if (results.status === 'failed-browser') {
                    let object = thisprofilebrowser
                        .tasker
                        .search(thisprofilebrowser.index, thisprofilebrowser.tasker.storage);
                    object.cookies_saved = "Browser Error";
                    thisprofilebrowser
                        .tasker
                        .save();
                    let message = {
                        title: "Browser Closed",
                        body: (
                            "Account: " + thisprofilebrowser.email + " Browser Closed, if thisprofilebrowse" +
                            "r wasn't intentional, something is wrong"
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                } else {
                    let object = thisprofilebrowser
                        .tasker
                        .search(thisprofilebrowser.index, thisprofilebrowser.tasker.storage);
                    object.cookies_saved = "Browser Error";
                    thisprofilebrowser
                        .tasker
                        .save();
                    let message = {
                        title: "Browser Closed",
                        body: (
                            "Account: " + thisprofilebrowser.email + " Browser Closed, if this wasn't inten" +
                            "tional, something is wrong"
                        )
                    }
                    ipcRenderer.invoke('nova-message', JSON.stringify(message));
                }
            })
    }
    profileTester() {
        let thisNovaProfile = this;
        $(
            `#profile-${thisNovaProfile.id} > li > div.top-user-buttons > button.btn.btn-primary.transaction-button.profile-test-button`
        ).fadeOut(500)
        $(
            `#profile-${thisNovaProfile.id} > li > div.top-user-buttons > button.btn.btn-primary.transaction-button.profile-test-button`
        ).fadeIn(300)
        ipcRenderer
            .invoke('profile-test', JSON.stringify(thisNovaProfile))
            .then(function (results) {
                if (results.status === 'success') {
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Working'
                    )
                } else if (results.status === 'failed') {
                    $(`#profile-${thisNovaProfile.id} .account-status .second-label`).text(
                        'Failed Test'
                    )
                }
            })
    }

}

// empty variable to eventually save the dom table for all the tasks
let profile_DOM_items;
var nova_profiles = [];

// temporary storage for holding items
exports.storage = JSON.parse(localStorage.getItem('profile-items')) || [];
exports.showing = false;
// save temporary storage to permanent for reading after closing the app
exports.save = function () {
    localStorage.setItem('profile-items', JSON.stringify(thisprofile.storage))
}

// the id of the menu
exports.id = "profile";
exports.name = "Profiles"
// where i want the menu to come out of and show at loading
exports.hiddenClass = "hidden-right";

// this helps keep track of the latest task id alternatively just create another
// storage key and keep incrementing that.
exports.getNewId = function () {
    let response;
    if (thisprofile.storage.length > 0) {
        let latest = thisprofile
            .storage[thisprofile.storage.length - 1]
            .index + 1;
        response = {
            index: latest,
            tag: "P" + latest
        }
    } else {
        response = {
            index: 1,
            tag: "P1"
        }
    }
    return response;
}

// gets the dom element of the menu
exports.getElement = function () {
    return $(`#${thisprofile.id}`);
}

// dom structure for instantiating the element
exports.contents = `
    <div id="${thisprofile.id}" class="main-task ${thisprofile.hiddenClass}">
        <div style="position:relative;">
         <h3 class="inline-item">PROFILES</h3>
         <!--<button id="refresh-${thisprofile.id}-list" title="refresh profiles view"  class="tooltips inline-item btn btn-secondary btn-small">refresh</button>-->
         <button id="import-profiles"  title="Import Profiles"  class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/import.svg"/></button>
         <button id="export-profiles" title="Export Profiles" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/export.svg"/></button>
         <button id="login-all-profiles" title="Login all Profiles" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/login_p.svg"/></button>
         <button id="test-profiles" title="Test all Profiles" class="tooltips inline-item btn btn-secondary btn-small"><img  class="btnimg" src="../Assets/img/test_all.svg"/></button>
         <button id="delete-all-profiles" title="Delete all Profiles" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/delete_all.svg"/></button>
         <button id="add-new-${thisprofile.id}"  title="Add a Profile" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/add_user.svg"/></button>
         <input title="Search Visible Profiles" style="padding:10px; border-radius:5px; border:none; margin-left:15px; background-color: rgba(255,255,255, 0.1); color: white;" placeholder="Search" id="profile-search" type="text">
         <button id="visible-login" title="toggle between request-based<br>and browser login" class="tooltips inline-item btn btn-secondary btn-small" value="false" style="background: #ffffff03; border: 1px solid #ffffff1a;">Invisible Login</button>
         <button id="raffle" title="Enter your profiles<br>into an amazon raffle" class="tooltips inline-item btn btn-secondary btn-small">Enter Raffle</button>
         <div style="position:absolute;right:20px;top:7px;">
         <button id="view-all-profiles"  title="View all profiles"  class="view-profiles-btn tooltips inline-item btn btn-secondary btn-small active"><img class="btnimg" src="../Assets/img/Amazon_logo.svg"/> <img class="btnimg" src="../Assets/img/Walmart_logo.svg"/></button>
         <button id="view-amz-profiles"  title="View Amazon profiles"  class="view-profiles-btn tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/Amazon_logo.svg"/></button>
         <button id="view-wal-profiles"  title="View Walmart profiles"  class="view-profiles-btn tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/Walmart_logo.svg"/></button>
        </div>
         </div>
        <div class="main-content-container">
        <div id="get-all-profiles">
        </div>  
        </div>
    </div>
    <style>
    </style>
`;

function filterbymodule(value){
    console.log(value)
    if(value!='all'){
        $("#get-all-profiles>div").filter(function () {
            $(this).toggle($(this).text().toLowerCase().indexOf(value.toLowerCase()) > -1)
        });
        let results = $(".user-card").filter(function () {
            return $(this).css("display") != "none"
        });
    } else {
        $("#get-all-profiles>div").show();
        $('.view-profiles-btn').removeClass('active');
        $('#view-all-profiles').addClass('active');
    }
}

let showing = "all";

exports.addButtonFunctions = function () {
    let addProfile = thisprofile.addProfile;
    let generator = thisprofile.getNewId;
 
    $('#view-all-profiles').click(function (e) {
        showing = "all";
        //filter all profiles that are of any type
        filterbymodule("all");
        
    })
    $('#view-amz-profiles').click(function (e) {
        showing = "amazon";
        $('.view-profiles-btn').removeClass('active');
        let target = $(e.target);
        target.addClass('active');
        filterbymodule("amazon");
    })
    $('#view-wal-profiles').click(function (e) {
        showing = "walmart";
        $('.view-profiles-btn').removeClass('active');
        let target = $(e.target);
        target.addClass('active');
        filterbymodule("walmart");
    })

    $('#delete-all-profiles').click(function (e){
        let question = {
            title: `Are you sure you want to delete ALL visible profiles?`,
            message: "You will have to stop and remove any tasks currrently using these profiles manua" +
                    "lly."
        }
        ipcRenderer
            .invoke('nova-choice', JSON.stringify(question))
            .then(function (results) {
                if (results === true) {
                    console.log('deleting all profiles')
                    $(`.profile-card:visible`).toArray().forEach(async function(e, i){
                        await timer(i * 100);
                        document.novaprofiles[$(e).attr('id').split('-')[1]].delete(true);
                    })
                }
            })
    })
    $('#import-profiles').click(function (e) {
        ipcRenderer
            .invoke('importProfiles')
            .then(function (result) {
                console.log('after function')
                console.log(result)
                for (res in result) {
                    index = generator();
                    result[res]["index"] = index.index;
                    result[res]["id"] = index.tag;
                    addProfile(result[res], true);
                }

                console.log(result)
            });
    })
    $('#export-profiles').click(function (e) {
        ipcRenderer.invoke('exportProfiles', JSON.stringify(thisprofile.storage));
    })
    $('#test-profiles').click(function (e) {
        $('#test-profiles').css('color', '#4effac');
        var profilesArr = [];
        if(profilesArr.length > 0){
            thisprofile
                .storage
                .forEach(function (profile) {
                    if ($(`#profile-${profile.id}`).css('display') !== 'none') {
                        profilesArr.push(profile)
                    }
                })
    
            ipcRenderer.invoke('test-Amazon-Group', JSON.stringify(profilesArr))
        } else {
            console.log('Attempted to strat profiles, but there are no profiles to test...', 'error')
        }
    })
    $('#login-all-profiles').click(function (e) {
        $('#login-all-profiles').css('color', '#4effac');
		$(`.profile-card:visible`).toArray().forEach(async function (e, i) {
			await timer(i * 500);
			document.novaprofiles[$(e).attr('id').split('-')[1]].siteLogin(false);
		})
        $('#login-all-profiles').css('color', 'white');
    })
    $('#visible-login').click(function (e) {
        let button = $($(e.target)[0]);
        let value = button.val()
        console.log(value+" "+typeof value)
        ipcRenderer.invoke('stopCluster').then(function (result) {
            if(value == "false"){
                console.log("visible now")
                button.css({background: '', border: ''});
                button.text('Visible Login');
                button.val(true);
            }else{
                console.log("invisible now")
                button.css({background: '#ffffff03', border: '1px solid #ffffff1a'});
                button.text('Invisible Login');
                button.val(false);
            }
        });
    })
    $('#add-new-profile').click(function (e) {
        $('#copy-cloud-info').hide();
        $('.form-sections').css({'gap': '0'});
        thisprofile.showModal();
        $('#new-profile-submit').text('Create Profile');
        $('.billing-profile').addClass('hidden');
        $('.account-form').removeClass('hidden');
    })
    $('#raffle').click(function (e) {
        thisprofile.showRaffleModal();
        $("#raffle-profile-id").val("ALL");
    })
    $('#new-profile-submit').click(function (e) {
        let random = Math.floor(Math.random() * 6) + 1;
        let index = generator()
        let module = $('#profile-sites-module option:selected').val();
        let profile;
        let user_agent = {};
        let domain = 'com';
        //set domains
        switch (module) {
            case 'amazonca':
                domain = 'ca';
                break;
            case 'amazonuk':
                domain = 'co.uk';
                break;
            case 'amazonjp':
                domain = 'co.jp';
                break;
            case 'amazonit':
                domain = 'it';
                break;
        }
        switch (module) {
            case 'amazonca':
            case 'amazonuk':
            case 'amazonjp':
            case 'amazonit':
            case 'Amazon':
                user_agent.type = $('select[name="user-agent-select"] option:selected').val()
                profile = {
                    index: index.index,
                    id: index.tag,
                    module: module,
                    user_agent: user_agent,
                    email: $('#profile-account').val(),
                    password: $('#profile-password').val(),
                    proxy: $('#profile-proxy').val(),
                    image: '../Assets/img/profiles/Profile ' + random + ".svg",
                    active: false,
                    cookies_saved: false,
                    cookies_used_successfully: false,
                    cookiesObject: '',
                    domain: domain
                }
                break;
            case 'Bestbuy':
                user_agent.type = $('select[name="user-agent-select"] option:selected').val()
                profile = {
                    index: index.index,
                    id: index.tag,
                    module: module,
                    user_agent: user_agent,
                    email: $('#profile-account').val(),
                    password: $('#profile-password').val(),
                    proxy: $('#profile-proxy').val(),
                    image: '../Assets/img/profiles/Profile ' + random + ".svg",
                    active: false,
                    cookies_saved: false,
                    cookies_used_successfully: false,
                    cookiesObject: ''
                }
                break;
            case 'Walmart':
                user_agent.type = $('select[name="user-agent-select"] option:selected').val()
                var cardExp = $('#profile-card-expiration').val().replace('/','');
                profile = {
                    index: index.index,
                    id: index.tag,
                    module: module,
                    first_name: $('#profile-first-name').val(),
                    last_name: $('#profile-last-name').val(),
                    shipping_email: $('#profile-email').val(),
                    email: $('#profile-account').val(),
                    password: $('#profile-password').val(),
                    city: $('#profile-city').val(),
                    phone: $('#profile-phone').val(),
                    street: $('#profile-street').val(),
                    unit: $('#profile-unit').val(),
                    state: $('#profile-state').val(),
                    zip: $('#profile-zip').val(),
                    card_type: $('#profile-card-type option:selected').val(),
                    card_number: $('#profile-card-number').val(),
                    card_expiration: $('#profile-card-expiration').val(),
                    card_exp_mm: cardExp.substr(0,2),
                    card_exp_yy: cardExp.substr(2,2),
                    card_security: $('#profile-card-security').val(),
                    user_agent: user_agent,
                    proxy: $('#profile-proxy').val(),
                    image: '../Assets/img/profiles/Profile ' + random + ".svg",
                    active: false,
                    cookies_saved: false,
                    cookies_used_successfully: false,
                    cookiesObject: ''
                }
                break;
            case 'Shopify':
                var cardExp = $('#profile-card-expiration').val().replace('/','');
                profile = {
                    index: index.index,
                    id: index.tag,
                    module: $('#profile-sites-module option:selected').val(),
                    first_name: $('#profile-first-name').val(),
                    last_name: $('#profile-last-name').val(),
                    email: $('#profile-email').val(),
                    city: $('#profile-city').val(),
                    street: $('#profile-street').val(),
                    unit: $('#profile-unit').val(),
                    state: $('#profile-state').val(),
                    zip: $('#profile-zip').val(),
                    card_type: $('#profile-card-type option:selected').val(),
                    card_number: $('#profile-card-number').val(),
                    card_expiration: $('#profile-card-expiration').val(),
                    card_exp_mm: cardExp.substr(0,2),
                    card_exp_yy: cardExp.substr(2,2),
                    card_security: $('#profile-card-security').val(),
                    image: '../Assets/img/profiles/Profile ' + random + ".svg"
                }
                break;
        }
        if ($('#new-profile-submit').text() == 'Create Profile') {

            addProfile(profile, true);
            thisprofile.hideModal();
        }

    })
    $("#raffle-submit").click(function (e) {
        let sku = $('#raffle-sku').val();
        let site = $('#raffle-sites-module').val().trim();
        if(sku.length != 10 && site.includes("amazon")){
            alert('Invalid SKU');
            return;
        }
        let visibleProfiles = [];
        
        if($("#raffle-profile-id").val() == "ALL"){
            $(`.profile-card.${site}-card:visible`).toArray().forEach(async function(e, i){
                let profileid = $(e).attr('id').split('-')[1];
                visibleProfiles.push(profileid);
            })
        }else{
            visibleProfiles.push($("#raffle-profile-id").val());
        }

        thisprofile.hideRaffleModal();

        ipcRenderer.invoke(
            'enter-raffle',
            JSON.stringify({site: site, sku: sku, visibleProfiles: visibleProfiles})
        )
    })
    $('#profiles-modal .modal-close').click(function (e) {
        thisprofile.hideModal();
    })


    $('#profiles-raffle-modal .modal-close').click(function (e) {
        thisprofile.hideRaffleModal();
    })

    $('.close-modal').click(function (e) {
        thisprofile.hideModal();
        thisprofile.hideRaffleModal();
    });

    $(`#refresh-${thisprofile.id}-list`).click(function (e) {
        $(profile_DOM_items).empty()
        thisprofile.getProfiles();
    })
    $("#new-profile-form").submit(function (e) {
        e.preventDefault();
    });
    $('select#profile-sites-module').on('change', function (e) {
        let string = $('#profile-sites-module option:selected').val()
        document.logger("changing profile module: " + string)
        switch (string) {
            case 'amazonca':
            case 'amazonuk':
            case 'amazonjp':
            case 'amazonit':
            case 'Amazon':
                $('.form-sections').css({'gap': '0'});
                $('.billing-profile').addClass('hidden');
                $('.account-form').removeClass('hidden');
                break;
            case 'Walmart':
                $('.form-sections').css({'gap': '14px'});
                $('.billing-profile').removeClass('hidden');
                $('.account-form').removeClass('hidden');
                break;
            case 'Bestbuy':
                $('.billing-profile').addClass('hidden');
                $('.account-form').removeClass('hidden');
                break;
            case 'Shopify':
                $('.billing-profile').removeClass('hidden');
                $('.account-form').addClass('hidden');
                break;
        }
    })
    //toggle view to all when profile search becomes active
    $('#profile-search').on('focus', function (e) {
        filterbymodule('all')
    })
    $("#profile-search").on("keyup", function () {
        var value = $(this)
            .val()
            .toLowerCase();
        $("#get-all-profiles>div").filter(function () {
            $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1)
        });
        let results = $(".user-card").filter(function () {
            return $(this).css("display") != "none"
        });
    });
    
}

// creates the element and shows it afterwards
exports.instantiate = function () {
    return new Promise(function (resolve, reject) {
        document.logger('instantiating profiles')
        document
            .menuItems
            .push(thisprofile);
        $('.main.wrapper').append(thisprofile.contents);
        profile_DOM_items = $('#get-all-profiles')
        thisprofile.CreateModal();
        thisprofile.CreateRaffleModal();
        thisprofile.getProfiles();
        thisprofile.addButtonFunctions();
        $(function() {
            // tooltip
            function onHoverToggleTooltip(e) {
                var $this = $(this),
                    title = $this.attr('title'),
                    type = e.type,
                    offset = $this.offset(),
                    xOffset = e.pageX - offset.left + 10,
                    yOffset = e.pageY - offset.top + 30;
                if (type == 'mouseenter') {
                    $this.data('tipText', title).removeAttr('title');
                    $this.append('<span class="title">' + title + '</span>').fadeIn(250);
                    $this.find('.title')
                        .css('top', (yOffset) + 'px')
                        .css('left', (xOffset) + 'px');
                } else if (type == 'mouseleave') {
                    $this.attr('title', $this.data('tipText'));
                    $this.find('.title').fadeOut().remove();
                } else if (type == 'mousemove') {
                    $this.find('.title')
                        .css('top', (yOffset) + 'px')
                        .css('left', (xOffset) + 'px');
                }
            }
            $(document.querySelectorAll('#profile .tooltips')).on({
                mouseenter: onHoverToggleTooltip,
                mouseleave: onHoverToggleTooltip,
                mousemove: onHoverToggleTooltip
            });
            // obfuscate this code...
        })
        resolve(true)
    })
    
}

// shows the element, this gets called from the callback after instantiation
exports.show = function (callback) {
    if (thisprofile.showing === false) {
        if (document.currentOpenWindow) {
            document
                .currentOpenWindow
                .hide();
        }
        document.currentOpenWindow = thisprofile;
        thisprofile.showing = true;
        let profilestab = thisprofile.getElement();
        setTimeout(function () {
            $(profilestab[0]).removeClass(`${thisprofile.hiddenClass}`)
        }, 100);
    }
    if (callback) {
        return callback
    }
}

// hides the element if we are switching to another menu
exports.hide = function () {
    let profilestab = thisprofile.getElement();
    $(profilestab[0]).addClass(`${thisprofile.hiddenClass}`);
    thisprofile.showing = false;
}

// gets all the tasks from memory
exports.getProfiles = function () {
    thisprofile
        .storage
        .forEach(function (profile) {
            if (!profile.user_agent) {
                profile.user_agent = {
                    type: 'Desktop',
                    string: 'none'
                };
                thisprofile.save();
            }
            thisprofile.addProfile(profile)
        })
}

exports.clearProfiles = function () {
    $(profile_DOM_items).empty();
}

// this adds 1 task as a child to the table
exports.addProfile = function (profile, isNew = false) {
    filterbymodule("all")
    let newProfile
    switch (profile.module) {
        case 'Shopify':
            newProfile = `
            <div id="profile-${profile.id}" class="profile-card shopify-card">
                    <p style="display: none;">${profile.module}</p>
                    <li class="user-card">
                    <div class="user-inner">
                        <img  class="user-photo" src="${profile.image}"/>
                        <div class="user-details">
                            <p class="user-name">Name: ${profile.first_name} ${profile.last_name} </p>
                            <p class="user-id">Id: ${profile.id}</p>
                            <p class="user-city">From: ${profile.city}</p>
                            <p >Email: <br><span class="user-email">${profile.email}</span> </p>
                        </div>
                    </div>
                    <button class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}">Delete</button>
                    <!-- <button class="btn btn-secondary message-button" value="${profile.id}">Edit</button> -->
                </li>
            </div>
            `;
            break;
        case 'Amazon':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'

            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '' || profile.proxy == 'local') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
            <div id="profile-${profile.id}" class="profile-card amazon-card" data-module="${profile.module}">
                <p style="display: none;">${profile.module}</p>
                <li class="user-card">
                <img  class="user-photo" src="${profile.image}"/>
                <div class="user-inner">                    
                    <div class="user-details">
                    <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                    <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                    <p class="account-status"><span class="main-label">Status:</span> <span class="second-label">${profile.cookies_saved || "idle"}</span></p>
                    <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                    <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                    <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                    </div>
                </div>
                <div class="top-user-buttons" style="display:none;">
                <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                <button style="background:#ff9c00;" data-id="profile-test-tool" class="btn btn-primary transaction-button profile-test-button" onclick="novaprofiles['${profile.id}'].profileTester();" value="${profile.id}"><img width="20px" src="../Assets/img/test.svg"/></button>
                </div>
                <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                <p class="profile-tooltip profile-test-tool hidden">Test Profile</p>
            </li>
            </div>
            `;
            break;
        case 'amazonca':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'

            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '' || profile.proxy == 'local') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
                <div id="profile-${profile.id}" class="profile-card amazon-card" data-module="${profile.module}">
                    <p style="display: none;">Amazon CA</p>
                    <li class="user-card">
                    <img  class="user-photo" src="${profile.image}"/>
                    <div class="user-inner">                    
                        <div class="user-details">
                        <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                        <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                        <p class="account-status"><span class="main-label">Status:</span> <span class="second-label">${profile.cookies_saved || "idle"}</span></p>
                        <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                        <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                        <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                        </div>
                    </div>
                    <div class="top-user-buttons" style="display:none;">
                    <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                    <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                    <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                    <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                    <button style="background:#ff9c00;" data-id="profile-test-tool" class="btn btn-primary transaction-button profile-test-button" onclick="novaprofiles['${profile.id}'].profileTester();" value="${profile.id}"><img width="20px" src="../Assets/img/test.svg"/></button>
                    </div>
                    <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                    <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                    <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                    <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                    <p class="profile-tooltip profile-test-tool hidden">Test Profile</p>
                </li>
                </div>
                `;
            break;
        case 'amazonuk':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'

            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
                <div id="profile-${profile.id}" class="profile-card amazon-card" data-module="${profile.module}">
                    <p style="display: none;">Amazon UK</p>
                    <li class="user-card">
                    <img  class="user-photo" src="${profile.image}"/>
                    <div class="user-inner">                    
                        <div class="user-details">
                        <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                        <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                        <p class="account-status"><span class="main-label">Status:</span> <span class="second-label">${profile.cookies_saved || "idle"}</span></p>
                        <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                        <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                        <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                        </div>
                    </div>
                    <div class="top-user-buttons" style="display:none;">
                    <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                    <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                    <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                    <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                    <button style="background:#ff9c00;" data-id="profile-test-tool" class="btn btn-primary transaction-button profile-test-button" onclick="novaprofiles['${profile.id}'].profileTester();" value="${profile.id}"><img width="20px" src="../Assets/img/test.svg"/></button>
                    </div>
                    <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                    <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                    <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                    <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                    <p class="profile-tooltip profile-test-tool hidden">Test Profile</p>
                </li>
                </div>
                `;
            break;
        case 'amazonjp':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'

            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '' || profile.proxy == 'local') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
                <div id="profile-${profile.id}" class="profile-card amazon-card" data-module="${profile.module}">
                    <p style="display: none;">Amazon JP</p>
                    <li class="user-card">
                    <img  class="user-photo" src="${profile.image}"/>
                    <div class="user-inner">                    
                        <div class="user-details">
                        <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                        <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                        <p class="account-status"><span class="main-label">Status:</span> <span class="second-label">${profile.cookies_saved || "idle"}</span></p>
                        <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                        <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                        <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                        </div>
                    </div>
                    <div class="top-user-buttons" style="display:none;">
                    <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                    <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                    <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                    <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                    <button style="background:#ff9c00;" data-id="profile-test-tool" class="btn btn-primary transaction-button profile-test-button" onclick="novaprofiles['${profile.id}'].profileTester();" value="${profile.id}"><img width="20px" src="../Assets/img/test.svg"/></button>
                    </div>
                    <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                    <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                    <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                    <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                    <p class="profile-tooltip profile-test-tool hidden">Test Profile</p>
                </li>
                </div>
                `;
            break;
        case 'amazonit':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'

            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '' || profile.proxy == 'local') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
                <div id="profile-${profile.id}" class="profile-card amazon-card" data-module="${profile.module}">
                    <p style="display: none;">Amazon IT</p>
                    <li class="user-card">
                    <img  class="user-photo" src="${profile.image}"/>
                    <div class="user-inner">                    
                        <div class="user-details">
                        <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                        <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                        <p class="account-status"><span class="main-label">Status:</span> <span class="second-label">${profile.cookies_saved || "idle"}</span></p>
                        <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                        <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                        <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                        </div>
                    </div>
                    <div class="top-user-buttons" style="display:none;">
                    <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                    <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                    <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                    <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                    <button style="background:#ff9c00;" data-id="profile-test-tool" class="btn btn-primary transaction-button profile-test-button" onclick="novaprofiles['${profile.id}'].profileTester();" value="${profile.id}"><img width="20px" src="../Assets/img/test.svg"/></button>
                    </div>
                    <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                    <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                    <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                    <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                    <p class="profile-tooltip profile-test-tool hidden">Test Profile</p>
                </li>
                </div>
                `;
            break;
        case 'Bestbuy':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'
            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '' || profile.proxy == 'local') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
            <div id="profile-${profile.id}" class="profile-card bestbuy-card">
                <p style="display: none;">${profile.module}</p>
                <li class="user-card">
                    <img  class="user-photo" src="${profile.image}"/>
                    <div class="user-inner">
                        <div class="user-details">
                            <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                            <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                            <p class="account-status"><span class="main-label">Status:</span> ${profile.cookies_saved || "idle"} </p>
                            <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                            <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                            <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                        </div>
                    </div>
                    <div class="top-user-buttons" style="display:none;">
                        <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                        <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                        <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                        <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                    </div>
                    <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                    <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                    <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                    <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                </li>
            </div>
            `;
            break;
        case 'Walmart':
            profile_proxy = 'Local IP'
            user_agent = 'Desktop'
            if (!profile.user_agent.type) {
                user_agent = 'Delete Profile!!!!'
            } else {
                user_agent = profile.user_agent.type
            }
            if (profile.proxy == null || !profile.proxy || profile.proxy == '' || profile.proxy == 'local') {
                profile_proxy = 'Local IP'
            } else {
                profile_proxy = profile.proxy
            }
            acc_type = 'Normal'
            if (profile.type == null || !profile.type) {
                acc_type = 'Normal'
            } else {
                acc_type = profile.type
            }
            newProfile = `
            <div id="profile-${profile.id}" class="profile-card walmart-card" data-module="Walmart">
                <p style="display: none;">${profile.module}</p>
                <li class="user-card">
                    <img  class="user-photo" src="${profile.image}"/>
                    <div class="user-inner">
                        <div class="user-details">
                            <p class="user-id"><span class="main-label">Id:</span> ${profile.id}</p>                        
                            <p><span class="main-label">Email:</span> <span class="user-email">${profile.email}</span> </p>
                            <p class="account-status"><span class="main-label">Status:</span> <span class="second-label">${profile.cookies_saved || "idle"}</span></p>
                            <p ><span class="main-label">Type:</span> <span class="user-type">${acc_type}</span> </p>
                            <p ><span class="main-label">Device:</span> <span class="user-device">${user_agent}</span> </p>
                            <p ><span class="main-label">Proxy:</span> <span class="user-proxy">${profile_proxy}</span> </p>  
                        </div>
                    </div>
                    <div class="top-user-buttons" style="display:none;">
                        <button style="background:#00b3ffcc;" data-id="profile-browse-tool" class="btn btn-primary transaction-button profile-browser-button" onclick="novaprofiles['${profile.id}'].profileBrowser();"><img width="20px" src="../Assets/img/profile_browse.svg"/></button>
                        <button style="background:#4effadcc;" data-id="profile-login-tool" class="btn btn-primary transaction-button profile-login-button" onclick="novaprofiles['${profile.id}'].siteLogin();"><img width="20px"src="../Assets/img/Login.svg"/></button>
                        <button style="background:#ff36ffcc;" data-id="profile-edit-tool" class="btn btn-secondary transaction-button profile-edit-button" onclick="novaprofiles['${profile.id}'].edit();" value="${profile.id}"><img width="20px" src="../Assets/img/Edit.svg"/></button>
                        <button style="background:#ff5e00cc;" data-id="profile-delete-tool" class="btn btn-primary transaction-button profile-delete-button" onclick="novaprofiles['${profile.id}'].delete();" value="${profile.id}"><img width="20px" src="../Assets/img/Delete.svg"/></button>
                        <button style="background:#ff9c00;" data-id="profile-test-tool" class="btn btn-primary transaction-button profile-test-button" onclick="novaprofiles['${profile.id}'].profileTester();" value="${profile.id}"><img width="20px" src="../Assets/img/test.svg"/></button>
                    </div>
                    <p class="profile-tooltip profile-browse-tool hidden" >Profile Browser</p>
                    <p class="profile-tooltip profile-login-tool hidden">Profile Login</p>
                    <p class="profile-tooltip profile-edit-tool hidden">Edit Profile</p>
                    <p class="profile-tooltip profile-delete-tool hidden">Delete Profile</p>
                    <p class="profile-tooltip profile-test-tool hidden">Test Profile</p>
                </li>
            </div>
            `;
            break;
    }

    if (isNew) {
        document.logger('saving new profile')
        thisprofile
            .storage
            .push(profile);
        thisprofile.save();
        document.playActionSound();
    }
    if (!isNew) {
    }
    $(profile_DOM_items).append(newProfile);
    nova_profiles[profile.id] = new NovaProfile(profile, thisprofile);
    $(`#profile-${profile.id} .user-card .transaction-button`).hover(function (e) {
        let value = '#profile-' + profile.id + ' .profile-tooltip.' + $(this).data(
            "id"
        );
        $(value).removeClass('hidden');
    });
    $(`#profile-${profile.id} .user-card .transaction-button`).mouseleave(
        function (e) {
            let value = '#profile-' + profile.id + ' .profile-tooltip';
            $(value).addClass('hidden');
        }
    );
    $(`#profile-${profile.id} .user-card`).hover(function (e) {
        $(this)
            .children('.top-user-buttons')
            .show();
    });
    $(`#profile-${profile.id} .user-card`).mouseleave(function (e) {
        $(this)
            .children('.top-user-buttons')
            .hide();
    });
}

exports.deleteProfile = function (profileid) {
    let index = thisprofile
        .storage
        .findIndex(function (x) {
            return x.id === profileid
        });
    thisprofile
        .storage
        .splice(index, 1);
    delete document.novaprofiles[profileid];
    thisprofile.save();
}

exports.importProfiles = function () {
    // work on implementing csv task file imports
}

exports.hideModal = function () {
    $('#new-profile-form')[0].reset();
    $('#profiles-modal').addClass(thisprofile.hiddenClass);
}

exports.showModal = function (profile) {
    $('#profiles-modal').removeClass(thisprofile.hiddenClass);
}

exports.hideRaffleModal = function () {
    $('#new-profile-form')[0].reset();
    $('#profiles-raffle-modal').addClass(thisprofile.hiddenClass);
}

exports.showRaffleModal = function (profile) {
    $('#profiles-raffle-modal').removeClass(thisprofile.hiddenClass);
}

exports.CreateModal = function () {
    $('body').append(
        `
    <div id="profiles-modal" class="modal-message-window ${thisprofile.hiddenClass}">
    <div class="modal-window-contents" style="max-height: 600px; width: 800px;">
        <div class="modal-window-controls">
            <div class="modal-close"></div>
        </div>
        <div class="close-modal" style="z-index:-1;width:100%;height:100%;top:0;left:0;position:fixed;">
        </div>
        <div class="modal-inner-contents">
            <form id="new-profile-form">
            <div class="select-group-profile-module">
            <div class="select-group">
                        <label for="module-selection">Select Site Module</label>
                        <select class="select" name="module-selection" id="profile-sites-module">
                            <option value="Amazon">Amazon</option>
                            <!-- <option value="Bestbuy">Bestbuy</option> -->
                            <option value="Walmart">Walmart</option>
                            <option value="amazonca">Amazon CA</option>
                            <option value="amazonuk">Amazon UK</option>
                            <option value="amazonjp">Amazon JP</option>
                            <option value="amazonit">Amazon IT</option>
                        </select>
                    </div>
                    </div>
                <div class="form-sections">
                    
                    <div id="account-form">
                    
                        <div class="select-group account-form">
                            <label for="user-agent-select">Device Type</label>
                            <select class="select" name="user-agent-select" id="user-agent-group">
                                <option value="Mobile">Mobile</option>
                                <option value="Desktop">Desktop</option>
                            </select>
                        </div>
                        <div class="select-group account-form">
                            <label for="first-name">Account Email</label>
                            <input id="profile-account" type="text" name="first-name">
                        </div>
                        <div class="select-group account-form">
                            <label for="last-name">Account Password</label>
                            <input id="profile-password" type="password" name="last-name">
                            <p id="show-password"><img src="../Assets/img/eye.svg"></svg></p>
                        </div>
                        <div class="select-group account-form">
                            <label for="proxy-ip">Account Proxy</label>
                            <input id="profile-proxy" type="text" name="proxy-ip">
                        </div>
                        <div class="select-group billing-profile">
                            <label for="first-name">First Name</label>
                            <input id="profile-first-name" type="text" name="first-name">
                        </div>
                        <div class="select-group billing-profile">
                            <label for="last-name">Last Name</label>
                            <input id="profile-last-name" type="text" name="last-name">
                        </div>
                        <div class="select-group billing-profile">
                            <label for="email">Email</label>
                            <input id="profile-email" type="text" name="email">
                        </div>
                        <div class="select-group billing-profile">
                            <label for="phone">Phone</label>
                            <input id="profile-phone" type="text" name="phone">
                        </div>
                    </div>
                    
                    <div id="billing-profile">
                    <div class="select-group billing-profile">
                    <label for="street">Street Address</label>
                    <input id="profile-street" type="text" name="street">
                </div>
                <div class="select-group billing-profile">
                    <label for="unit">Unit Number</label>
                    <input id="profile-unit" type="text" name="unit">
                </div>
                <div class="select-group billing-profile">
                    <label for="city">City</label>
                    <input id="profile-city" type="text" name="city">
                </div>
                <div class="select-group billing-profile">
                    <label for="state">State</label>
                    <input id="profile-state" type="text" name="state" maxlength="2">
                </div>
                <div class="select-group billing-profile">
                    <label for="state">Zip Code</label>
                    <input id="profile-zip" type="text" name="zip">
                </div>
                <div class="select-group billing-profile">
                    <label for="card-type">Type</label>
                    <select class="select" name="card-type" id="profile-card-type">
                        <option value="amex">AMEX</option>
                        <option value="visa">VISA</option>
                        <option value="mastercard">MASTERCARD</option>
                        <option value="discover">DISCOVER</option>
                        <option value="other">OTHER</option>
                    </select>
                </div>
                <div class="select-group billing-profile">
                    <label for="card-number">Card Number</label>
                    <input id="profile-card-number" type="number" name="card-number" size="16">
                </div>
                <div class="select-group billing-profile">
                    <label for="card-expiration">Card Expiration</label>
                    <input id="profile-card-expiration" type="text" name="card-expiration">
                </div>
                <div class="select-group billing-profile">
                    <label for="card-security">Card Security Code</label>
                    <input id="profile-card-security" type="number" name="card-security" size="3">
                    
                
                
                    </div>
                    
                      
            </form>
            
        </div>
    </div>
    <button id="new-profile-submit" onClick="" class="btn">Create Profile</button>
            <div style="display:inline-block" id="cloud-info-div">
                    <input id="cloud-info" type="text" style="display:none!important;">
                    <button class="btn" id="copy-cloud-info">☁</button>
                    </div> 
</div>
    `
    )
    $('#show-password').click(function (e) {
        var x = document.getElementById("profile-password");
        if (x.type === "password") {
            $('#show-password img').attr("src","../Assets/img/eye2.svg");
            x.type = "text";
        } else {
            $('#show-password img').attr("src","../Assets/img/eye.svg");
            x.type = "password";
        }
    })
	$('#profile-card-expiration').mask('00/00', {
		placeholder: "MM/YY"
	});
	
}

exports.CreateRaffleModal = function () {
    $('body').append(
        `
        <div id="profiles-raffle-modal" class="modal-message-window ${thisprofile.hiddenClass}">
            <div class="modal-window-contents" style="max-height: 300px; width: 500px;">
                <div class="modal-window-controls">
                    <div class="modal-close"></div>
                </div>
                <div class="close-modal" style="z-index:-1;width:100%;height:100%;top:0;left:0;position:fixed;">
                </div>
                <div class="modal-inner-contents">
                    <form id="new-profile-form">
                        <input id="raffle-profile-id" type="hidden" name="raffle-profile-id">
                        <div class="select-group">
                            <label for="module-selection">Select Site Module</label>
                            <select class="select" name="module-selection" id="raffle-sites-module">
                                <option value="amazon">Amazon</option>
                                <!-- <option value="Bestbuy">Bestbuy</option> -->
                                <option value="Walmart">Walmart</option>
                                <option value="amazonca">Amazon CA</option>
                                <option value="amazonuk">Amazon UK</option>
                                <option value="amazonjp">Amazon JP</option>
                                <option value="amazonit">Amazon IT</option>
                            </select>
                        </div>
                </div>
                <div class="form-sections" style="height: 150px;">
                    <div class="select-group">
                        <label for="sku">SKU/ASIN</label>
                        <input id="raffle-sku" type="text" name="sku" placeholder="B09DFCB66S" value="B09DFCB66S">
                    </div>
                </div>
                <button id="raffle-submit" onClick="" class="btn">Enter Raffle</button>
            </div>
        </div>`
    )
}

document.novaprofiles = []

document.novaprofiles = nova_profiles;

exports.search = function (nameKey, myArray) {
    for (var i = 0; i < myArray.length; i++) {
        if (myArray[i].index === nameKey) {
            return myArray[i];
        }
    }
}
}catch(err){
    console.log(err)
}