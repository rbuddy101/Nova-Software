try {

const bytenode = require('bytenode');
const v8 = require('v8');
const {
    ipcRenderer,
    electron,
    shell
} = require("electron");

exports.id = "settings";
exports.hiddenClass = "hidden-right";
exports.getElement = function() {
    return $(`#${ this.id }`);
}

const taskID_regex = /\b[nN][0-9]+/gm;
class NovaDiscordMonitors {
    constructor(monitor, tasker) {
        this.site = monitor.site;
        this.link = monitor.link;
        this.index = monitor.index;
        this.name = monitor.name;
        this.tag = monitor.tag;
        this.tasker = tasker;
    }
    start() {
        let obj = nova_discord_monitors[this.tag]
        ipcRenderer.invoke('discord-monitor', obj.link);
    }
    delete() {
        let thisNovaMonitor = this
        let question = {
            title: `Are you sure you want to delete monitor "${ this.name }"?`,
            message: ""
        }
        ipcRenderer.invoke('nova-choice', JSON.stringify(question)).then(
            function(results) {
                if (results === true) {
                    // if backend deletion succeeded, delete temp array entry as well as dom element and permanent session storage
                    // console.log('deleting monitor ' + thisNovaMonitor.tag);
                    thisNovaMonitor.tasker.deleteMonitor(thisNovaMonitor.tag);
                    let monitor_object_index = nova_discord_monitors.indexOf(thisNovaMonitor.tag);
                    nova_discord_monitors.splice(monitor_object_index, 1);
                    setTimeout(function() {
                        let monitor_tag = thisNovaMonitor.tag;
                        $(`#monitor-${monitor_tag}`).fadeOut('fast', function() {
                            $(`#monitor-${monitor_tag}`).remove();
                        });
                    }, 100)
                } else {
                    // console.log('canceled profile deletion')
                }
            }
        )
    }
}

let nova_discord_monitors = [];
let thissettings = this;

// let storedMonitors = JSON.parse(localStorage.getItem('user-settings'))
// storedMonitors.monitors = [{
//     site: 'amazon',
//     link: 'https://discord.com/channels/765316643756048415/811393306873298954'
// },
// {
//     site: 'amazon',
//     link: 'https://discord.com/channels/812497297950507019/844756334150025256'
// }];
// localStorage.setItem('user-settings', JSON.stringify(storedMonitors))

exports.readItems = function() {
    let storedMonitors
    try{
        let storage =  JSON.parse(localStorage.getItem('user-settings'))
        if(storage) { storedMonitors = storage.monitors;}
        if (typeof storedMonitors !== 'undefined') {
            let constructedElements = [];
            storedMonitors.forEach(function(monitor) {
                constructedElements.push(new NovaDiscordMonitors(monitor, thissettings));
            })
            if (constructedElements.length > 0) {
                return constructedElements;
            } else {
                return null;
            }
        } else {
            return null;
        }
    } catch(err) {
        console.log(err)
    }
}

try {
    document.novadiscordmonitors = thissettings.readItems() || [];
} catch (err) {
    console.log(err)
}

exports.deleteMonitor = function(monitorid) {
    let index = thissettings.storage.monitors.findIndex(function(x){ return x.tag === monitorid});
    thissettings.storage.monitors.splice(index, 1);
    delete document.novadiscordmonitors[monitorid];
    thissettings.save();
}

exports.contents =
    `
    <div id="${ thissettings.id}" class="main-task ${ thissettings.hiddenClass}">
       <div>
            <h3 class="inline-item" style="text-align:center;">SETTINGS</h3>
        </div>
        <div class="main-content-container">
            <div class="settings-form " style="padding:15px!important; text-align: left; padding: 25px; height: 94%; background: #00000033; margin: auto;">
                <div class="">
                <div class="select-group"><br><br>
                <label for="discord-webhook">Discord Webhook: </label>
                <input type="text" id="discord-webhook" class="tooltips" title="enter discord webhook" name="discord-webhook">
                <button class="tooltips" title="Apply webhook" id="test-webhook"></button>
                </div>
                <div class="select-group">
                <label for="checkout-sound-setting">Checkout Sound: </label>
                <input type="text" id="checkout-sound-setting"  name="checkout-sound-setting">
                <button class="tooltips" title="Select a sound file<br>to use for checkout<br>notifications" id="checkout-sound-browse"></button>
                </div>
                <div class="select-group">
                <label for="secondary-webhooks">Cart Webhooks</label>
                <label style="position:relative;" class="tooltips switch" title="Send cart notifications<br>through webhook">
                <input id="secondary-webhooks" type="checkbox">
                <span class="slider round"></span>
                </label>
                </div>
                <div class="select-group">
                <label for="private-webhooks">Private Webhooks</label>
                <label style="position:relative;" class="tooltips switch" title="Show order information<br>through webhook">
                <input id="private-webhooks" type="checkbox">
                <span class="slider round"></span>
                </label>
                </div>
                <div class="select-group">
                <label  class=""  for="discord-rpc-setting">Discord Status</label>
                <label style="position:relative;" title="Display NOVA on<br>discord status" class="switch tooltips">
                <input id="discord-rpc-setting" type="checkbox">
                <span class="slider round"></span>
                </label>
                </div>
                <div class="select-group">
                <label class="tooltips" style="position:relative;" for="background-select" title="Click to Select<br>a built-in theme">Theme</label>
                    <select style="margin-top:7px; position:relative" class="select" name="background-select" id="background-select">
                        <option value="background.jpg">Neon</option>
                        <option value="voyage.jpg">Phoenix</option>
                        <option value="background-woods.jpg">Woods</option>
                        <option value="background-cavern.jpg">Embers</option>
                        <option value="nebula-green.jpg">Desert</option>
                        <option value="background_shores.jpg">Shore</option>
                        <option value="discovery.jpg">Discovery</option>
                        <option value="despair.jpg">Despair</option>
                        <option value="tech.jpg">Tech</option>
                        <option value="background-dark.jpg">Dark</option>
                    </select>
                </div>
                <div style="margin-top:15px;">
                <input style="position:relative;" class="tooltips" title="Disable music by<br>default when i open<br>the application" type="checkbox" name="music-checkbox" value="enabled" id="music-checkbox">
                <span>Disable Music by Default.</span>
                <br><br>
                <input style="position:relative;" class="tooltips" title="Remove all ui effects<br>in order to increase<br>performance" type="checkbox" name="performance-mode" value="disabled" id="performance-mode">
                <span>Remove GUI Effects <small>(requires restart)</small></span>  
                </div>
                <button class="btn button tooltips" title="Commit to all Changes" id="save-settings">Save Settings</button>
                <br><br>
                </div>
                <div class="">
                <p style="font-size:1em; line-height:1em;">Deactivate this copy of nova?<br><br><strong><span style="margin-bottom:15px!important; font-weight:600; font-size:1.5em;">Note:</span></strong><br><br>You need to deactive this copy in order to use this key on another computer.</p>
                <input type="checkbox" name="im-sure" id="deactivate-check">
                <span>I'm sure I know what im doing.</span>    
                <button class="btn button" disabled id="unbind-nova-key">DEACTIVATE KEY</button>
                </div>
                <div class="" id="discord-monitor">
                <div class="select-group">
                <label for="discord-monitor-name">Monitor Name</label>
                <input type="text" id="discord-monitor-name" name="discord-monitor-name">
                <label for="discord-monitor-link">Link</label>
                <input type="text" id="discord-monitor-link" name="discord-monitor-link">
                </div>
                <div class="select-group">
                <button class="btn button" id="add-monitor" >Add Monitor</button>
                </div>
                <div class="select-group" id="monitors-container">
                <table class="table table-bordered" id="discord-monitors" width="100%">
                    <thead>
                    </thead>
                    <tbody id="discord-monitor-list">
                    </tbody>
                </table>
                </div>
                </div>
            </div>
        </div>
    </div>
`;

exports.storage = JSON.parse(localStorage.getItem('user-settings')) || {};
exports.showing = false;
exports.save = function() {
    document.logger('saving settings');
    localStorage.setItem('user-settings', JSON.stringify(thissettings.storage));
}

exports.addEventListeners = function() {
    let settings = thissettings;
    $('#background-select').change(function(e) {
        let background = $('#background-select option:selected').val();
        let newBackgroundPath = "../Assets/img/" + background;
        $('body').css('background', 'url(' + newBackgroundPath + ')');
        if (background != "voyage.jpg") {
            $('body').addClass('before_disabled');
        } else {
            $('body').removeClass('before_disabled');
        }
        settings.storage.background = background;
        settings.save();
    })
    $('#save-settings').click(function(e) {
        settings.storage.discord_webhook = $('#discord-webhook').val();
        settings.storage.checkout_sound = encodeURIComponent($('#checkout-sound-setting').val());
        settings.storage.music = $('#music-checkbox').prop('checked');
        settings.storage.performance_mode = $('#performance-mode').prop('checked');
        settings.storage.discordrpc = $('#discord-rpc-setting').prop('checked');
        settings.storage.secondary_webhooks = $('#secondary-webhooks').prop('checked');
        settings.storage.private_webhooks = $('#private-webhooks').prop('checked');

        settings.save();
        let message = {
            title: "Settings Saved",
            body: ("Your settings have been saved, you may now make your tasks!")
        }
        ipcRenderer.invoke('nova-message', JSON.stringify(message));
        ipcRenderer.invoke('settings-update');
    });

    $('#test-webhook').click(function(e) {
        settings.storage.discord_webhook = $('#discord-webhook').val();

        if (settings.storage.discord_webhook.includes('discord') == true || settings.storage.discord_webhook.includes('aycd') === true) {
            settings.save();
            ipcRenderer.invoke('test-webhook', JSON.stringify(settings.storage.discord_webhook)).then(
                function(results) {
                    if (results.success === true) {
                        let message = {
                            title: "Webhook Success",
                            body: ("Webhook sent successfully, let the cooking commense...")
                        }
                        ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    } else {
                        let message = {
                            title: "Webhook Failed",
                            body: ("Check Webhook URL, it seems to be incorrect")
                        }
                        ipcRenderer.invoke('nova-message', JSON.stringify(message));
                    }
                }
            )
        } else {
            let message = {
                title: "Webhook Failed",
                body: ("Check Webhook URL, it seems to be incorrect")
            }
            ipcRenderer.invoke('nova-message', JSON.stringify(message));
        }
    });
    $('#checkout-sound-browse').click(function(e) {
        ipcRenderer.invoke('selectCheckoutSound');
    })
    $('#deactivate-check').click(function(e) {
        document.logger('is sure:' + $('#deactivate-check').prop("checked"))
        if ($('#deactivate-check').prop('checked') == true) {
            $('#unbind-nova-key').addClass("warning");
            $('#unbind-nova-key').prop("disabled", false)

        } else {
            $('#unbind-nova-key').removeClass("warning");
            $('#unbind-nova-key').prop("disabled", true)

        }
    });
    $('#unbind-nova-key').click(function(e) {
        ipcRenderer.invoke('deactivate-nova').then(function(results) {
            document.logger('deactivate request');
        })
    });
    $('#console-button').click(function (e) {
        $('#console').addClass('console-active');
        // $(".main.wrapper").hide()
    });
    $('#console-close').click(function (e) {
        $('#console').removeClass('console-active');
        // $(".main.wrapper").hide()
    });
    $(document).on('keydown', function (event) {
        if (event.key == "Escape") {
            $('#user-console-input').blur();
            $('#console').removeClass('console-active');
            // $(".main.wrapper").show()
        };
        if (event.keyCode == "192") {
            event.preventDefault()
            $('#console').toggleClass('console-active');
            let active = $('#console').hasClass('console-active')
            if (active) {
                // $(".main.wrapper").hide()
                $('#user-console-input').focus();
            } else {
                // $(".main.wrapper").show()
                $('#user-console-input').blur();
            }
        };
    });
    let commands_storage = [""];
    let current_iteration = 0;
    $('#console').on('keydown', function (event) {
        if (event.key == "Enter") {
            current_iteration = 0;
            let input = $('#user-console-input').val();
            let parsed_input = input.split(" ");
            let clean = input.replace(/</g, "&lt;").replace(/>/g, "&gt;");
            document.logger(clean, null, true);
            $('#user-console-input').val('');
            switch (parsed_input[0]) {
                case 'tasks':
                    let tasks = Array.from(document.novatasks);
                    switch (parsed_input[1]) {
                        case 'start':
                            if (parsed_input[2]) {
                                if (parsed_input[2] == "all") {
                                    document.logger('all tasks started');
                                    $('#start_all').click();
                                } else if (taskID_regex.test(parsed_input[2])) {
                                    let task_id = parsed_input[2].toUpperCase();
                                    try {
                                        let found = false;
                                        for (var i = 0; i < tasks.length; i++) {
                                            if (tasks[i].id === task_id) {
                                                found = true;
                                                tasks[i].start();
                                                document.logger(`task ${tasks[i].id} started`);
                                                break;
                                            }
                                        }
                                        if (!found) {
                                            console.logger('A task with that ID does not exist...')
                                        }
                                    } catch (err) {
                                        document.logger(err);
                                    }
                                } else {
                                    document.logger('could not start ' + parsed_input[2]);
                                }
                            } else {
                                document.logger(`please provide a specific task id or write "all" if you wish to start all stasks`, "warning");
                            }
                            break;
                        case 'status':
                            if (parsed_input[2]) {
                                if (parsed_input[2] == "all") {
                                    tasks.forEach(function(task) {
                                        document.logger("id: " + task.id + " status: " + task.status);
                                    })
                                } else if (taskID_regex.test(parsed_input[2])) {
                                    let task_id = parsed_input[2].toUpperCase();
                                    try {
                                        let found = false;
                                        for (var i = 0; i < tasks.length; i++) {
                                            if (tasks[i].id === task_id) {
                                                found = true;
                                                document.logger(tasks[i].id + " status: " + tasks[i].status);
                                                break;
                                            }
                                        }
                                        if (!found) {
                                            console.logger('A task with that ID does not exist...', "warning")
                                        }
                                    } catch (err) {
                                        document.logger(err);
                                    }
                                } else {
                                    document.logger('could get status for ' + parsed_input[2], "warning");
                                }
                            } else {
                                document.logger(`please provide a specific task id or write "all" if you wish to see the status for all tasks`, "warning");
                            }
                            break;
                        case 'stop':
                            if (parsed_input[2]) {
                                if (parsed_input[2] == "all") {
                                    document.logger('all stop started');
                                    $('#stop_all').click();
                                } else if (taskID_regex.test(parsed_input[2])) {
                                    let task_id = parsed_input[2].toUpperCase();
                                    try {
                                        let found = false;
                                        for (var i = 0; i < tasks.length; i++) {
                                            if (tasks[i].id === task_id) {
                                                found = true;
                                                tasks[i].stop();
                                                document.logger(`task ${tasks[i].id} stopped`);
                                                break;
                                            }
                                        }
                                        if (!found) {
                                            console.logger('A task with that ID does not exist...')
                                        }
                                    } catch (err) {
                                        document.logger(err);
                                    }
                                } else {
                                    document.logger('could not stop ' + parsed_input[2]);
                                }
                            } else {
                                document.logger(`please provide a specific task id or write "all" if you wish to stop all stasks`, "warning");
                            }
                            break;
                        case 'd':
                        case 'del':
                        case 'delete':
                            if (parsed_input[2]) {
                                if (parsed_input[2] == "all") {
                                    tasks.forEach(function(task) {
                                        task.delete();
                                    })
                                    document.logger('all tasks deleted');
                                } else if (taskID_regex.test(parsed_input[2])) {
                                    let task_id = parsed_input[2].toUpperCase();
                                    try {
                                        let found = false;
                                        for (var i = 0; i < tasks.length; i++) {
                                            console.log(i)
                                            if (tasks[i].id === task_id) {
                                                found = true;
                                                tasks[i].delete();
                                                document.logger(`task ${tasks[i].id} deleted`);
                                                break;
                                            }
                                        }
                                        if (!found) {
                                            console.logger('A task with that ID does not exist...', "warning")
                                        }
                                    } catch (err) {
                                        document.logger(err);
                                    }
                                } else {
                                    document.logger('could not delete ' + parsed_input[2]);
                                }
                            } else {
                                document.logger(`please provide a specific task id or write "all" if you wish to delete all stasks`, "error");
                            }
                            break;
                        case 'l':
                        case 'list':
                            document.logger("total number of tasks: " + tasks.length);
                            tasks.forEach(function(task) {
                                document.logger("   id: " + task.id + " sku: " + task.sku + " site: " + task.site + " status: " + task.status);
                            })
                            break;
                        case 'help':
                            document.logger("tasks commands:",'help');
                            document.logger("- tasks help",'help');
                            document.logger("- tasks list (list all current tasks' statuses)",'help');
                            document.logger("- tasks start [all | taskID]",'help');
                            document.logger("- tasks stop [all | taskID]",'help');
                            document.logger("- tasks delete [all | taskID]",'help');
                            break;
                        default:
                            document.logger(`Unrecognized command "${ parsed_input[1] }" for tasks, type "tasks help" for a list of valid commands.`, "error")
                            break;
                    }
                    break;
                case 'clear':
                    $("#console-content>div>p").remove();
                    break;
                case 'close':
                case 'quit':
                case 'exit':
                    document.logger('Application will close...');
                    setTimeout(function () {
                        ipcRenderer.invoke('close-application');
                    }, 1000);
                    break;
                case 'edit':
                    // handle task editing.
                    break;
                case 'export_settings':
                    let storageTasks = localStorage.getItem('task-items');
                    let storageProfiles = localStorage.getItem('profile-items');
                    let storageSettings = localStorage.getItem('user-settings');
                    let storageProxys = localStorage.getItem('proxy-items');
                    let settingsString = `{ task-items: ${ storageTasks }, profile-items: ${ storageProfiles }, user-settings: ${ storageSettings }, proxy-items: ${ storageProxys } }`;
                    let encodedString = btoa(settingsString);
                    ipcRenderer.invoke('save-application-settings', encodedString).then(function(results) {}).catch(function(err) {
                        document.logger(err)
                    });
                    document.logger('success: settings saved to documents folder', "help");
                    break;
                case 'load_settings':
                    ipcRenderer.invoke('load-application-settings').then(function(results) {
                        let settings = atob(results)
                        document.logger('settings: ' + settings);
                    }).catch(function(err) {
                        document.logger(err)
                    });
                    document.logger('success: settings loaded from documents folder', "help");

                    break;
                case 'help':
                    document.logger('commands:', "help");
                    document.logger('- help (display commands)', "help");
                    document.logger('- clear (clear the console)', "help");
                    document.logger('- tasks help (display task commands)', "help");
                    document.logger('- quit (quits the application)', "help");
                    break;
                case 'reload':
                    document.logger('Application restarting...');
                    setTimeout(function () {
                        ipcRenderer.invoke('reload-application').then(function(results) {
                            document.logger(results)
                        })
                    }, 1000);
                case ' ':
                    document.logger('null');
                default:
                    setTimeout(function () {
                        document.logger('You entered an unrecognized command! Type "help" for a list of valid commands.', "warning");
                    }, 500);
                    break;
            }
            commands_storage.unshift(clean);
        }
        if (event.keyCode == "38") {
            $('#user-console-input').val(commands_storage[current_iteration]);
            if (current_iteration <= commands_storage.length) {
                current_iteration++;
            }
        }
        if (event.keyCode == "40") {
            $('#user-console-input').val(commands_storage[current_iteration]);
            if (current_iteration > 0) {
                current_iteration--;
            }
        }
    });

    $('#console').click(function (e) {
        // let text;
        // let textItems = $('#console p').toArray();
        // textItems.forEach(function(item){
        //     text += item.innerHTML+"<br>";
        // })
        // clipboard.writeHTML(text);
        // $(`body`).append(`
        //     <p id="pbcopied">COPIED</p>
        // `);
        // setTimeout(function(){
        //     $('#pbcopied').remove();
        // },2000);
    });
    $('.discord_link > a').on('click', function () {
        shell.openExternal($(thissettings).attr('url'))
    });
}

exports.addButtonFunctions = function() {
    let addMonitor = thissettings.addMonitor;
    let generator = thissettings.getNewId;
    $('#add-monitor').click(function(e) {
        $('#add-monitor').fadeOut(1000)
        $('#add-monitor').fadeIn(1000)
        let index = generator();
        let module = 'Amazon';
        let monitor;
        monitor = {
            index: index.index,
            tag: index.tag,
            site: module,
            link: $('#discord-monitor-link').val(),
            name: $('#discord-monitor-name').val()
        }
        addMonitor(monitor, true);
    })
}

exports.addMonitorButtonValues = function(monitorID) {
    // console.log('adding click handlers for monitor ' + monitorID);
    $(`#monitor-${monitorID} .square_button`).click(function(e) {
        let value = e.target.value;
        switch (value) {
            case "start":
                $(`#monitor-${monitorID} .start_button`).addClass('pressed-square-button');
                document.novadiscordmonitors[monitorID].start();
                break;
            case "delete":
                document.novadiscordmonitors[monitorID].delete();
                break;
        }
    })
}

exports.instantiate = function(callback) {
    return new Promise(function(resolve, reject) {     
        $('.main.wrapper').append(thissettings.contents);
        thissettings.applySettings();
        thissettings.addEventListeners();
        if (callback) {
            setTimeout(function() {
                callback()
            }, 0)
        }
        thissettings.getMonitors();
        thissettings.addButtonFunctions();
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
            $(document.querySelectorAll('#settings .tooltips')).on({
                mouseenter: onHoverToggleTooltip,
                mouseleave: onHoverToggleTooltip,
                mousemove: onHoverToggleTooltip
            });
            // obfuscate this code...
        })
        resolve(true)
    })
}

exports.show = function(callback) {
    if (thissettings.showing === false) {
        if (document.currentOpenWindow) {
            document.currentOpenWindow.hide();
        }
        document.currentOpenWindow = thissettings;
        thissettings.showing = true;
        let settingsTab = thissettings.getElement();
        setTimeout(function() {
            $(settingsTab[0]).removeClass(`${ thissettings.hiddenClass }`)
        }, 100);
    }
    if (callback) {
        return callback
    }
}

exports.hide = function() {
    let settingsTab = thissettings.getElement();
    $(settingsTab[0]).addClass(`${ thissettings.hiddenClass }`);
    thissettings.showing = false;
}

exports.applySettings = function() {
    $('#discord-webhook').val(thissettings.storage.discord_webhook);
    if (typeof thissettings.storage.checkout_sound !== 'undefined' && thissettings.storage.checkout_sound !== '')
        $('#checkout-sound-setting').val(decodeURIComponent(thissettings.storage.checkout_sound));
    $('#captcha-key').val(thissettings.storage.captcha_key);
    $('#music-checkbox').prop('checked', thissettings.storage.music);
    $('#performance-mode').prop('checked', thissettings.storage.performance_mode);
    if(thissettings.storage.discordrpc == true || typeof thissettings.storage.discordrpc === 'undefined')
        $('#discord-rpc-setting').prop('checked', true);
    if(thissettings.storage.secondary_webhooks == true || typeof thissettings.storage.secondary_webhooks === 'undefined')
        $('#secondary-webhooks').prop('checked', true);
    if(thissettings.storage.private_webhooks == true)
        $('#private-webhooks').prop('checked', true);
    let background = thissettings.storage.background || "voyage.jpg";
    let performance_mode = thissettings.storage.performance_mode || false;
    if (background != "voyage.jpg") {
        $('body').addClass('before_disabled');
    }
    $(`#background-select option[value="${ background }"]`).prop('selected', true);
    let newBackgroundPath = "../Assets/img/" + background;
    $('body').css('background', 'url(' + newBackgroundPath + ')');
    if (performance_mode) {
        $('.main').toggleClass('notransition');
        $('canvas').remove();
    }
    document.logger('Applying settings');
    // console.log(thissettings.storage)
}



exports.getNewId = function() {
    let response;
    if (typeof thissettings.storage.monitors === undefined) {
        thissettings.storage.monitors = [];
    }
    if (typeof thissettings.storage.monitors !== undefined && thissettings.storage.monitors.length > 0) {
        let latest = thissettings.storage.monitors[thissettings.storage.monitors.length - 1].index + 1;
        response = {
            index: latest,
            tag: "M" + latest
        }
    } else {
        response = {
            index: 1,
            tag: "M1"
        }
    }
    return response;
}

exports.addMonitor = function(monitor, isNew = false) {
    newMonitor = `
    <tr id="monitor-${monitor.tag}">
        <td class="discord_link"><a url="${monitor.link}">${monitor.name}</a></td>
        <td class="control-buttons">
            <button value="start" onclick="" class="square_button start_button"></button>
            <button value="delete" onclick="" class="square_button delete_button"></button>
        </td>
    </tr>
    `;
    if (isNew) {
        // console.log('saving new item')
        if (typeof thissettings.storage.monitors === 'undefined') {
            thissettings.storage.monitors = [];
        }
        thissettings.storage.monitors.push(monitor);
        thissettings.save();
    }
    $('#discord-monitor-list').append(newMonitor);
    nova_discord_monitors[monitor.tag] = new NovaDiscordMonitors(monitor, thissettings);
    thissettings.addMonitorButtonValues(monitor.tag);
}

exports.getMonitors = function() {
    if (typeof thissettings.storage.monitors === 'undefined') {
        thissettings.storage.monitors = [];
    } else if (thissettings.storage.monitors.length > 0) {
        thissettings.storage.monitors.forEach(function(monitor) {
            thissettings.addMonitor(monitor)
        })
    }
    thissettings.save();
}

document.novadiscordmonitors = [];

document.novadiscordmonitors = nova_discord_monitors;

}catch(err){
    console.log(err)
}