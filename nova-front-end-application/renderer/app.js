try {
    // nova's main frontend process tasked with instantiation of menu items and their respective functions
const bytenode = require('bytenode');
const v8 = require('v8');
const {
    ipcRenderer,
    shell,
    webFrame
} = require("electron");
webFrame.setZoomFactor(1)
webFrame.setVisualZoomLevelLimits(1, 1)

const menu = require('./menus/menu');
const tasks = require('./menus/tasks');
const proxy = require('./menus/proxy');
const settings = require('./menus/settings');
const profiles = require('./menus/profiles');
const analytics = require('./menus/analytics');
const {
    timer
} = require('../functions/functions');
let activeTasks = [];

function getDate() {
    let date_ob = new Date();
    let date = ("0" + date_ob.getDate()).slice(-2);
    let month = ("0" + (date_ob.getMonth() + 1)).slice(-2);
    let hours = date_ob.getHours();
    if (hours < 10) {
        hours = '0' + hours;
    }
    let minutes = date_ob.getMinutes();
    let seconds = date_ob.getSeconds();
    return month + "/" + date + " " + hours + ":" + minutes + ":" + seconds;
}

document.playDeleteSound = function () {
    let deleteSound = new Audio('../Assets/audio/trash.wav');
    deleteSound.volume = .04;
    deleteSound.play();
}

document.playActionSound = function () {
    let actionSound = new Audio('../Assets/audio/flash.wav');
    actionSound.volume = .04;
    actionSound.play();
}

document.addCustomSku = function (sku, name, site, maxPrice) {
    console.log(sku)
    console.log(site)
    console.log(name)
    console.log(maxPrice)
    try {
        tasks.addCustomSkuToModal(sku,name,site,maxPrice);
    } catch (error) {
        console.log("Caught error in app.js")
        console.log(error)
    }
}

document.returnTasks = function () {
    console.log('Returning tasks')
    condensedTasks = []
    document.novatasks.forEach(task => {
        smallTask = {
            id: task.id,
            sku: task.sku,
            site: task.site,
            product_description: task.product_description,
            email: task.billing_profile.email,
            status: task.status,
        }
        condensedTasks.push(smallTask)
    })
    return JSON.stringify(condensedTasks)
}
document.testRender = function () {
    tasks.renderSkus()
}
document.restartTaskIds = async function (taskIds) {
    TasksToRestart = taskIds
    console.log(TasksToRestart)
    document.novatasks.forEach(function (task) {
        if (TasksToRestart.includes(task.id)) {
            task.stop()
            console.log("Stopping: " + task.id)
        }
    })
    await timer(1000)
    document.novatasks.forEach(function (task) {
        if (TasksToRestart.includes(task.id)) {
            task.start()
            console.log("Starting: " + task.id)

        }
    })
}

document.updateTasksStatus = function (taskid, status) {
    console.log('Updating task status for: ' + taskid + " With status: " + status)
    tasks.updateNovaTask(taskid, status)
}
document.updateAdvancedTasksStatus = function (taskid, status) {
    console.log('Updating task status for: ' + taskid + " With status: " + status)
    tasks.updateAdvancedNovaTask(taskid, status)
}

document.createMobileTasks = function (taskArr) {
    taskArr = JSON.parse(taskArr)
    $('#new-tasks-submit').fadeOut(150)
    let unchecked_boxes = $("input.checkbox:checkbox:not(:checked)");
    let unchecked_array = jQuery.makeArray(unchecked_boxes);
    let unchedked_box_names = [];
    unchecked_array.forEach(function (box) {
        unchedked_box_names.push(box.id);
    });
    console.log('Creating Task Via Mobile App')
    taskArr.forEach(function (taskObj) {
        tasks.addTask(taskObj, true, unchecked_array)
    })

}
document.menuItems = [];

let checkoutCache = {
    id: 0,
    items: [],
    active: false,
    item_destroyer: function () {
        if (this.active === false) {
            this.active = true;
            let destroyer = this;
            let items = this.items;
            var graphicsInterva = setInterval(function () {
                if (items.length > 0) {
                    let checkOutSound = new Audio($('#checkout-sound source').attr('src'));
                    checkOutSound.volume = .03;
                    checkOutSound.play();
                    let id = items[items.length - 1];
                    addCheckoutGraphic(id);
                    setTimeout(function () {
                        $(`#graphic-${id}`).remove();
                    }, 2000)
                    items.pop();
                } else {
                    clearInterval(graphicsInterva);
                    destroyer.active = false;
                }
            }, 2200);
        }
    },
    addOne: function () {
        this.items.push(this.id);
        this.item_destroyer();
        this.id++;
    }
};

document.playCheckoutSound = function () {
    checkoutCache.addOne();
}

function addCheckoutGraphic(id) {
    $('#loot-graphic-container .loot-inner').append(`
        <div id="graphic-${id}" class="loot-graphic">
            <img src="../Assets/img/copped.png"/>
            <h3>YOU<br>COPPED!!!</h3>
        </div>
    `);
}
// makes external links open in users default browser
$(document).on('click', 'a[href^="http"]', function (event) {
    event.preventDefault();
    shell.openExternal(this.href);
});

$("#get-cloud").on('click', function (event) {
    event.preventDefault();
    shell.openExternal("https://www.novaauth.com/account-tiers");
})

$("#buy-server1").on('click', function (event) {
    event.preventDefault();
    shell.openExternal("http://arsonservers.com/cart.php?a=add&pid=23&promocode=NovaBot20");
})

$("#buy-server2").on('click', function (event) {
    event.preventDefault();
    shell.openExternal("http://arsonservers.com/cart.php?a=add&pid=39&promocode=NovaBot20");
})

$("#buy-server3").on('click', function (event) {
    event.preventDefault();
    shell.openExternal("http://arsonservers.com/cart.php?a=add&pid=40&promocode=NovaBot20");
})

$("#buy-server4").on('click', function (event) {
    event.preventDefault();
    shell.openExternal("http://arsonservers.com/cart.php?a=add&pid=41&promocode=NovaBot20");
})

$("#request-item").on('click', function (event) {
    console.log("Showing Request item info")
    $("#request-item").hide()
    $("#buy-server").hide()

    $("#get-cloud").hide()
    $("#request-sku").show()
    $("#max-price").show()


    $("#request-sku-module").show()
    $("#send-request-item").show()
    $("#cancel-request-item").show()
})

$("#add-private-item").on('click', function (event) {
    console.log("Showing Request item info")
    $("#request-item").hide()
    $("#add-item").hide()
    $("#buy-server").hide()
    $("#request-name").hide()
    $("#get-cloud").hide()
    $("#request-sku").show()
    $("#max-price").show()

    $("#request-sku-module").show()
    $("#send-request-item").show()
    $("#cancel-request-item").show()
})

$("#add-item").on('click', function (event) {
    console.log("Showing Request item info")
    $("#request-item").hide()
    $("#add-item").hide()
    $("#buy-server").hide()

    $("#get-cloud").hide()
    $("#request-sku").show()
    $("#max-price").show()

    $("#request-name").show()
    $("#request-sku-module").show()
    $("#send-add-item").show()
    $("#cancel-request-item").show()
})

$("#buy-server").on('click', function (event) {
    console.log("Showing Request item info")
    $("#request-item").hide()
    $("#add-item").hide()
    $("#get-cloud").hide()
    $("#buy-server").hide()
    $(".arson-logo").show()
    $("#buy-server1").show()
    $("#buy-server2").show()
    $("#buy-server3").show()
    $("#buy-server4").show()
    $("#buy-exit").show()
})

$("#buy-exit").on('click', function (event) {
    console.log("Showing Request item info")
    $("#request-item").show()
    $("#add-item").show()
    $("#get-cloud").show()
    $("#buy-server").show()
    $(".arson-logo").hide()

    $("#buy-server1").hide()
    $("#buy-server2").hide()
    $("#buy-server3").hide()
    $("#buy-server4").hide()
    $("#buy-exit").hide()
})

$("#cancel-request-item").on('click', function (event) {
    $("#send-add-item").hide()
    $("#add-item").show()
    $("#request-item").show()
    $("#buy-server").show()

    $("#get-cloud").show()
    $("#request-sku").val("")
    $("#max-price").val("")

    $("#request-sku").hide()
    $("#max-price").hide()

    $("#request-name").hide()
    $("#request-sku-module").hide()
    $("#send-request-item").hide()
    $("#cancel-request-item").hide()

})
$("#send-request-item").on('click', function (event) {
    var site = $("#request-sku-module").val()
    var sku = $("#request-sku").val()
    if (sku.length > 8 && /^[A-Za-z0-9]*$/.test(sku)) {
        $("#request-sku").val("")
        $("#max-price").val("")

        $("#request-item").show()
        $("#add-item").show()
        $("#buy-server").show()

        $("#get-cloud").show()
        $("#request-sku").hide()
        $("#max-price").hide()

        $("#request-sku-module").hide()
        $("#send-request-item").hide()
        $("#cancel-request-item").hide()

        ipcRenderer.invoke('sku-request-good', sku, site);
    } else {
        ipcRenderer.invoke('sku-request-bad');
    }

})

$("#send-add-item").on('click', function (event) {
    var site = $("#request-sku-module").val()
    var sku = $("#request-sku").val()
    var name = $("#request-name").val()
    var maxPrice = $("#max-price").val()
    if (maxPrice == "") {
        maxPrice = "0"
    }
    if (sku.length > 8 && /^[A-Za-z0-9]*$/.test(sku)) {
        
        $("#request-sku").val("")
        $("#max-price").val("")
        $("#request-name").val("")
        $("#add-item").show()
        $("#request-item").show()
        $("#buy-server").show()

        $("#get-cloud").show()
        $("#request-sku").hide()
        $("#max-price").hide()
        $("#request-name").hide()
        $("#request-sku-module").hide()
        $("#send-add-item").hide()
        $("#cancel-request-item").hide()
        ipcRenderer.invoke('sku-request-good', sku, site, true, name, maxPrice);
    } else {
        ipcRenderer.invoke('sku-request-bad', true);
    }

})

document.logger = function (message, type, entry) {
    let time = getDate();
    let input = String(message);
    let cleanMessage = input.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    if (type) {
        let color;
        switch (type) {
            case "error":
                color = "red";
                break;
            case "help":
                color = "rgb(78, 255, 173)";
                break;
            case "warning":
                color = "orange";
                break;
            case "good":
                color = "green";
                break;
            case "link":
                color = "rgb(114, 137, 218)";
                break;
            default:
                color = "#3d81cf";
                break;
        }
        if (type !== 'link') {
            $('#console-content>div').append(`<p>${ time } <span style="color:${ color }">${ cleanMessage }</span></p>`);
        } else {
            $('#console-content>div').append(`<p>${ time } <a href=${ message }> <span style="color:${ color }">${ cleanMessage }</span></p>`);
        }
    } else if (!entry) {
        $('#console-content>div').append(`<p>${ time } <span style="color:gray">[NOVA] ${ cleanMessage }</span></p>`);
    } else {
        $('#console-content>div').append(`<p>${ time } - ${ cleanMessage }</p>`);
    }
    $('#console-content').scrollTop($('#console-content')[0].scrollHeight);
}

$(document).ready(function () {
    $('#close').click(function (e) {
        e.preventDefault();
        ipcRenderer.invoke('close-application');
    });
    $('#maximize').click(function (e) {
        e.preventDefault();
        ipcRenderer.invoke('maximize-application');
    });
    $('#minimize').click(function (e) {
        e.preventDefault();
        ipcRenderer.invoke('minimize-application');
    });
    $('.main.wrapper').append('<div id="loading" class="loading"></div>')
    document.logger('Loading Modules');
    document.imReady = function () {
        document.logger('Modules Loaded');
        $('#loading').remove();
        $('.main.wrapper .halfer').css("opacity", "1");

        function animateParagraph() {
            var typer = $("#animated-text");
            typer.css("min-height", typer.height())
            var text = typer.text().split("");
            typer.empty();
            var timeSpacing = 50;
            text.forEach(function (el, index) {
                setTimeout(function () {
                    typer.text(typer.text() + el);
                }, index * timeSpacing);
            });
        }
        animateParagraph();

        $('#login-sound')[0].volume = 0.2;
        $('#checkout-sound')[0].volume = 0.3;
        $('#background-music')[0].loop = true;
        $('#background-music')[0].volume = 0.05;
        $('#background-music')[0].play();

        $('#mute-button').click(function (e) {
            if ($('#background-music')[0].paused) {
                $('#background-music')[0].play();
                $('#mute-button').removeClass('selected-item');
            } else {
                $('#background-music')[0].pause();
                $('#mute-button').addClass('selected-item');
            }
        })

        function animationloop() {
            $('#robot-hands')
                .animate({
                    bottom: 30,
                    left: -15
                }, 1500)
                .animate({
                    bottom: 15,
                    left: -10
                }, 1500, animationloop);
        }
        animationloop();

        // login form controls

        $(document).click(function (event) {
            var text = $(event.target).text();
        });
        // window controls
        $('#register-button').click(function (e) {
            shell.openExternal('https://novaauth.com');
        })
        //help page
        $(document).keydown(function (e) {
            if (e.keyCode == 112) //F1
                shell.openExternal('https://guide.novabots.org/');
        })

        // handle logins
        $('#login-submit').click(function (e) {
            let credentials = {
                username: $('#username').val(),
                password: $('#password').val()
            }
            if (validateEmail(credentials.username) && credentials.password.length > 0) {
                let attempts = 0;
                $('.main.wrapper .halfer').animate({
                    bottom: 200,
                    opacity: "hide"
                }, 500);
                $('.main.wrapper').append('<div id="loading" class="loading"></div>')
                setTimeout(function () {
                    ipcRenderer.invoke('login-request', credentials)
                        .then(async function (response) {
                            let data = response;
                            if (data.authenticated) {
                                localStorage.setItem('authentication', JSON.stringify(response))
                                $('#login-sound')[0].play();
                                $('.main.wrapper').empty();
                                $('#background-music')[0].pause();
                                $('#background-video').remove();
                                $('.main.wrapper').addClass('access-granted')
                                $('#mute-button').addClass('selected-item');
                                ipcRenderer.invoke('user-authenticated', response);
                                document.logger('new user authenticated');
                                await menu.instantiate(menu.show);
                                tasks.instantiate(tasks.show);
                                settings.instantiate();
                                await profiles.instantiate();
                                proxy.instantiate();
                                analytics.instantiate();
                                
                                $("#buy-server").show()
                                $("#get-cloud").show();
                                $("#request-item").show();
                                $("#console-button").show();
                                
                                // loadActivation(data);
                            } else {
                                attempts++;
                                $('#wrong-password')[0].play();
                                document.logger('Invalid Credentials ' + attempts);
                                $('#loading').remove();
                                $('.main.wrapper .halfer').animate({
                                    bottom: 0,
                                    opacity: "show"
                                }, 1500);
                                ipcRenderer.invoke('done-loading');
                                showError(data.message);
                            }
                        })
                }, 1200)
            } else {
                ipcRenderer.invoke('done-loading');
                showError("Your Credentials appear to be invalid. Please double check them and try again.");
                document.logger('Invalid Credentials Provided');
            }
        })

        let authentication = JSON.parse(localStorage.getItem('authentication'));
        if (authentication) {
            if (authentication.key && authentication.authenticated) {
                $('.main.wrapper .halfer').animate({
                    bottom: 200,
                    opacity: "hide"
                }, 500);
                $('.main.wrapper').append('<div id="loading" class="loading"></div>')
                ipcRenderer.invoke('authentication-key-found', authentication).then(async function (response) {
                    if (response.authentic) {
                        $('#login-sound')[0].play();
                        $('.main.wrapper').empty();
                        $('#background-music')[0].pause();
                        $('#background-video').remove();
                        $('.main.wrapper').addClass('access-granted');
                        $('#mute-button').addClass('selected-item');
                        ipcRenderer.invoke('user-authenticated', authentication);
                        document.logger('user authenticated with pre-existing credentials')
                        await menu.instantiate(menu.show);
                        await tasks.instantiate(tasks.show);
                        await settings.instantiate();
                        await profiles.instantiate();
                        await proxy.instantiate();
                        await analytics.instantiate();
                        $("#buy-server").show()
                        $("#get-cloud").show();
                        $("#request-item").show();
                        $("#add-item").show();
                        $("#console-button").show();
                        // loadActivation(data);
                        console.log('Loading app')
                    } else {
                        localStorage.removeItem("authentication");
                        $('#wrong-password')[0].play();
                        $('#loading').remove();
                        $('.main.wrapper .halfer').animate({
                            bottom: 0,
                            opacity: "show"
                        }, 1500);
                        ipcRenderer.invoke('done-loading');
                        showError(response.message);
                    }
                })
            }
        } else {
            ipcRenderer.invoke('done-loading');
        }

        
        // modal window js:
        function validateEmail($email) {
            var emailReg = /^([\w-\.]+@([\w-]+\.)+[\w-]{2,4})?$/;
            return emailReg.test($email);
        }

        function showError(message) {
            ipcRenderer.invoke('error-login', message);
        }
        $('#modal-close').click(function () {
            document.closeModal()
        })

        document.closeModal = function () {
            $('#modal-message-window').animate({
                opacity: "hide"
            }, 500)
            setTimeout(function () {
                $('#modal-title').text('');
                $('#modal-message').text('');
                $('#modal-body').empty()
            }, 600)
        }

        document.showModalWindow = function (title, message, content, onclick, success, error) {
            $('#modal-title').text(title);
            $('#modal-message').text(message);
            $('#modal-body').append(content);
            $('#modal-message-window .btn').click(onclick);
            $('#modal-message-window').css('display', 'grid')
            $('#modal-message-window').css('opacity', '1')
            $('#modal-window-contents').animate({
                opacity: "show"
            }, 500)
        }
    }

    window.addEventListener('offline', function () {
        console.log('Internet Connection to auth server has been lost, stopping tasks');
        document.logger('Internet Connection lost');
        $('body').append('<div id="loading-disabler"></div>');
        $('.main.wrapper').append('<div id="loading" class="loading"></div>');
        document.novatasks.forEach(function (task) {
            let status = task.status;
            if (status == "idle" || status == "Idle") {} else {
                activeTasks.push(task.id);
                task.stop();
            }
        });
    });

    window.addEventListener('online', function () {
        console.log('Internet Connection to auth server has been re-establish, starting');
        document.logger('Connected To Internet');
        let authentication = JSON.parse(localStorage.getItem('authentication'));
        if (authentication) {
            if (authentication.key && authentication.authenticated) {
                $('.main.wrapper .halfer').animate({
                    bottom: 200,
                    opacity: "hide"
                }, 500);
                setTimeout(function () {
                    ipcRenderer.invoke('authentication-key-found', authentication).then(function (response) {
                        if (response.authentic) {
                            //stall all currently running tasks
                            $('#loading').remove();
                            $('#loading-disabler').remove();
                            if (activeTasks.length > 0) {
                                console.log('recovering from connection loss...');
                                console.log('attempting to tasks again.');
                                activeTasks.forEach(function (task) {
                                    let index = findNovaTask(task);
                                    console.log(index)
                                    document.novatasks[index].start();
                                });
                                activeTasks.empty();
                                console.log('done.');
                            }
                        } else {
                            localStorage.removeItem("authentication");
                            ipcRenderer.invoke('close-application');
                        }
                    })
                }, 1200);
            }
        }
    });

    function findNovaTask(taskID) {
        return document.novatasks.map(function (e) {
            return e.id;
        }).indexOf(taskID);
    }
});
}catch(err){
    console.log(err)
}
