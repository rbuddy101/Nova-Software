try {

const bytenode = require('bytenode');
const axios = require('axios-https-proxy-fix');
const v8 = require('v8');
const {
    ipcRenderer,
    BrowserWindowProxy,
    clipboard
} = require("electron");
const timer = function (ms) {
  return new Promise(function (res) {
    setTimeout(res, ms);
  })
}

var ctrlDown = false,
    ctrlKey = 17,
    cmdKey = 91,
    vKey = 86,
    cKey = 67,
    enterKey = 13,
    proxyReg = new RegExp(/([a-zA-Z0-9-'-''.''_']+):(\d{1,6}):?([a-zA-Z0-9-'-''.''_''!''+']+)?:?([a-zA-Z0-9-'-''.''_''!''+']+)?/g);

let thisproxy = this;

class ProxyGroup {
    constructor(group, tasker) {
        this.index = group.index;
        this.id = group.id;
        this.name = group.name;
        this.items = group.items || [];
        this.tasker = tasker;
    }
    isEvilProxy(proxy){
        return proxy.match(/^(10)\.(.*)\.(.*)\.(.*)/) || //10.x.x.x
        proxy.match(/^(172)\.(1[6-9]|2[0-9]|3[0-1])\.(.*)\.(.*)/) || //172.16.x.x - 172.31.255.255
        proxy.match(/^(192)\.(168)\.(.*)\.(.*)/) ||
        proxy.includes('0.0.0.0') ||
        proxy.includes('127.0.0.1') ||
        proxy.toLowerCase().includes('localhost');
    }
    proxyCheck(){
        ipcRenderer.invoke('proxy-check');    
    }
    addItem(item) {
        let object = this.tasker.search(this.index, this.tasker.storage);
        if (!object.items) {
            object.items = []
        }
        let value = item || $(`#${ this.tasker.id }-group-${ this.id } .${ this.tasker.id }-item-input`).val();
        if (value === "") {
            //if (value === "" || !proxyReg.test(value)) {

            ipcRenderer.invoke('error-login', 'The proxy is invalid or the input field is empty...')
            return;
        }
        if (this.isEvilProxy(value)) {
            ipcRenderer.invoke('error-login', "You can't do that...")
            return;
        }
        let listElement = $(`#${ this.tasker.id }-group-${ this.id } ul.${ this.tasker.id }-items`);
        let index = Math.max.apply(null, Object.keys(object.items).map(function (index) {
            return parseInt(object.items[index].index)
        })) + 1;
        if (object.items.length == 0) {
            index = 0;
        }
        let proxy = value.split(':');
        let axiosObj = "";
        if(proxy.length > 2){
            axiosObj = `http://${proxy[2]}:${proxy[3]}@${proxy[0]}:${proxy[1]}`

        }else{
            axiosObj = `http://${proxy[0]}:${proxy[1]}`
        }
        let itemObject = {
            index: index,
            value: value,
            axiosObj: axiosObj,
            rateLimited: false
        }
        let this_reference = this;
        listElement.append(`<li onClick="nova_proxys['${ this_reference.id }'].deleteItem(${ index });" data-id="${ index }" class="${ this_reference.tasker.id }-item">${ value }<a style="position:absolute;right:75px"></a></li>`);
        //document.playActionSound();
        // setTimeout(function(){            
        //     listElement.animate({ scrollTop: listElementHeight},  "fast");
        // },300);
        object.items.push(itemObject);
        let thisref = this;
        if (Object.keys(document.nova_proxys[thisref.id].items).map(function (index) {
                return parseInt(document.nova_proxys[thisref.id].items[index].index)
            }).indexOf(index) == -1) {
            document.nova_proxys[this.id].items.push(itemObject);
        }
        this.tasker.save();
        $(`#${ this.tasker.id }-group-${ this.id } .${ this.tasker.id }-item-input`).val('');
    }
    deleteGroup() {
        let thisProxyGroup = this;
        let question = {
            title: `Are you sure you want to delete the group ${ this.name }?`,
            message: `You will have to stop and remove any tasks currrently using ${ this.tasker.id } group manually.`,
        }
        ipcRenderer.invoke('nova-choice', JSON.stringify(question)).then(
            function (results) {
                if (results === true) {
                    // if backend deletion succeeded, delete temp array entry as well as dom element and permanent session storage
                    document.logger('deleting group ' + thisProxyGroup.id);
                    thisProxyGroup.tasker.deleteGroup(thisProxyGroup.id);
                    let group_index = nova_proxys.indexOf(thisProxyGroup.id);
                    nova_proxys.splice(group_index, 1);
                    let object = thisProxyGroup;
                    setTimeout(function () {
                        $(`#${ object.tasker.id }-group-${ object.id }`).fadeOut('slow', function () {
                            $(`#${ object.tasker.id }-group-${ object.id }`).remove();
                            document.playDeleteSound();
                        })
                    }, 300, object)
                } else {
                    document.logger('canceled group deletion')
                }
            }
        )
    }
    copyGroup() {
        let thisProxyGroup = this;
        thisProxyGroup.tasker.copyGroup(thisProxyGroup.id)
    }
    testGroup() {
        let thisProxyGroup = this;
        thisProxyGroup.tasker.testGroup(thisProxyGroup.id)
    }
    emptyGroup() {
        let thisProxyGroup = this;
        thisProxyGroup.tasker.emptyGroup(thisProxyGroup.id)
    }
    deleteItem(index) {
        let thisProxyGroup = this;
        let object = this.tasker.search(this.index, this.tasker.storage);
        document.logger('deleting proxy entry ' + index)
        object.items.splice(object.items.indexOf(this.tasker.search(index, object.items)), 1)
        this.tasker.save();
        setTimeout(function () {
            document.playDeleteSound();
            $(`#${ thisProxyGroup.tasker.id }-group-${ thisProxyGroup.id } .${ thisProxyGroup.tasker.id }-item[data-id="${index}"]`).remove();
        }, 300)
    }
}

exports.showing = false;
// empty variable to eventually save the dom table for all the tasks
let proxy_DOM_items;
var nova_proxys = [];

// temporary storage for holding items
exports.storage = JSON.parse(localStorage.getItem('proxy-items')) || [];

// save temporary storage to permanent for reading after closing the app
exports.save = function () {
    localStorage.setItem('proxy-items', JSON.stringify(thisproxy.storage))
}

// the id of the menu
exports.id = "proxy";

// where i want the menu to come out of and show at loading
exports.hiddenClass = "hidden-right";

// this helps keep track of the latest task id alternatively just create another storage key and keep incrementing that.
exports.getNewGroupId = function () {
    let response;
    if (thisproxy.storage.length > 0) {
        let latest = thisproxy.storage[thisproxy.storage.length - 1].index + 1;
        response = {
            index: latest,
            tag: "PG" + latest
        }
    } else {
        response = {
            index: 1,
            tag: "PG1"
        }
    }
    return response;
}

// gets the dom element of the menu
exports.getElement = function () {
    return $(`#${ thisproxy.id }`);
}

// dom structure for instantiating the element
exports.contents = `
    <div id="${thisproxy.id}" class="main-task ${thisproxy.hiddenClass}">
        <div>
         <h3 class="inline-item">PROXIES</h3><!--<button id="refresh-${thisproxy.id}-list" class="inline-item btn btn-secondary btn-small">refresh</button>--><button id="add-new-${thisproxy.id}-group"  title="Create new proxy group" class=" tooltips inline-item btn btn-secondary btn-small"><img class="btnimg"  src="../Assets/img/add_proxy.svg"/></button><!--<button id="import-${thisproxy.id}" class="inline-item btn btn-secondary btn-small">Import</button><button id="export-${thisproxy.id}" class="inline-item btn btn-secondary btn-small">Export</button>-->
        </div>
        <div class="main-content-container">
        <div id="${thisproxy.id}-list">
        </div>  
        </div>
    </div>
    <style>
    </style>
`;

exports.addButtonFunctions = function () {
    let This = thisproxy;
    let addGroup = thisproxy.addGroup;
    let generate = thisproxy.getNewGroupId;
    $(`#add-new-${thisproxy.id}-group`).click(function (e) {
        thisproxy.showModal();
    })
    $('#proxy-modal .modal-close').click(function (e) {
        thisproxy.hideModal();
    });
	$("#proxy-group-name").on("change keyup paste input", function () {
		groupName = $('#proxy-group-name')
		$(`#new-${thisproxy.id}-group-submit`).attr('disabled', groupName.val().length <= 0);
	});
    $('.close-modal').click(function (e) {
        thisproxy.hideModal();
    });
    $(`#new-${ This.id }-group-submit`).click(function (e) {
        e.preventDefault();
        let group = {};
        let newInfo = generate();
        group.name = $(`#${ This.id }-group-name`).val();
		if(group.name == ''){
			e.preventDefault()
			return
		}
        group.id = newInfo.tag;
        group.index = newInfo.index;
        addGroup(group, true);
        thisproxy.hideModal();
    });
    $(`#new-${ thisproxy.id }-form`).submit(function (e) {
        e.preventDefault();
    });
}

// creates the element and shows it afterwards
exports.instantiate = function (callback) {
    return new Promise(function (resolve, reject) {
        document.menuItems.push(thisproxy);
        document.logger('initializing proxy handle')
        $('.main.wrapper').append(thisproxy.contents);
        proxy_DOM_items = document.getElementById(`${thisproxy.id}-list`)
        thisproxy.CreateModal();
        thisproxy.addButtonFunctions();
        thisproxy.getProxys();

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
            $(document.querySelectorAll('#proxy .tooltips')).on({
                mouseenter: onHoverToggleTooltip,
                mouseleave: onHoverToggleTooltip,
                mousemove: onHoverToggleTooltip
            });
        })

        setTimeout(function () {
            if (callback) callback()
            resolve(true)
        }, 0)
    })
}

// shows the element, this gets called from the callback after instantiation
exports.show = function (callback) {
    if (thisproxy.showing === false) {
        if (document.currentOpenWindow) {
            document.currentOpenWindow.hide();
        }
        document.currentOpenWindow = thisproxy;
        thisproxy.showing = true;
        let taskstab = thisproxy.getElement();
        setTimeout(function () {
            $(taskstab[0]).removeClass(`${ thisproxy.hiddenClass }`)
        }, 100);
    }
    if (callback) {
        return callback
    }
}

// hides the element if we are switching to another menu
exports.hide = function () {
    let taskstab = thisproxy.getElement();
    $(taskstab[0]).addClass(`${ thisproxy.hiddenClass }`);
    thisproxy.showing = false;
}

// gets all the tasks from memory
exports.getProxys = function () {
    thisproxy.storage.forEach(function (group) {
        thisproxy.addGroup(group)
    })
}

exports.clearProxys = function () {
    $(proxy_DOM_items).empty();
}

exports.addGroup = function (group, isNew = false) {
    let children = "";
    let items = group.items;
    if (isNew == false && items) {
        items.forEach(function (item) {
            let domItem = `<li data-id="${ item.index }" onClick="nova_proxys['${ group.id }'].deleteItem(${ item.index });" class="${thisproxy.id}-item">${ item.value }<a style="position:absolute;right:75px"></a></li>`;
            children += domItem;
        });
    }
    let newGroup = `
    <div id="${ thisproxy.id }-group-${group.id}">
        <h4>${ group.name }</h4>
        <div class="${ thisproxy.id }-group-container">
            <ul class="${thisproxy.id}-items">
                ${ children }
            </u>                      
        </div>
        <div class="${ thisproxy.id }-control-group">
        <input class="${thisproxy.id}-item-input" onpaste="document.playActionSound(); return false;" placeholder="Enter a new proxy"></input><button onclick="nova_proxys['${ group.id }'].addItem(); nova_proxys['${ group.id }'].proxyCheck();" class="new-${ thisproxy.id }-item-submit" value="${ group.id }">+</button>
        </div>
        <div class="${ thisproxy.id }-control-group">
        <button class="${thisproxy.id}-group-test-item" onclick="nova_proxys['${ group.id }'].testGroup();">Test</button>
        <button class="${thisproxy.id}-group-copy-item" onclick="nova_proxys['${ group.id }'].copyGroup();">Copy</button>
        <button class="${thisproxy.id}-group-empty-item" onclick="nova_proxys['${ group.id }'].emptyGroup();">Empty</button>
        <button class="${thisproxy.id}-group-delete-item" onclick="nova_proxys['${ group.id }'].deleteGroup();">Delete</button>
        </div>
    </div>
    `;
    if (isNew) {
        document.logger('saving new proxy group')
        thisproxy.storage.push(group);
        thisproxy.save();
    }
    $(proxy_DOM_items).append(newGroup);
    nova_proxys[group.id] = new ProxyGroup(group, thisproxy);
    $(`#${ thisproxy.id }-group-${group.id} .${thisproxy.id}-item-input`).keydown(async function(e){
        if (ctrlDown && (e.keyCode == vKey)) {
            document.logger("pasting on" + group.id);
            const text = clipboard.readText();
            let result;
            while (result = proxyReg.exec(text)) {
                if(!nova_proxys[group.id].isEvilProxy(result[0]))
                    nova_proxys[group.id].addItem(result[0]);
            }
            await timer(2500);
            ipcRenderer.invoke('proxy-check');
        }else if(e.keyCode == enterKey){
            $(`#${ thisproxy.id }-group-${group.id} .new-${thisproxy.id}-item-submit`).click()
        }
    });
}

exports.deleteGroup = function (groupid) {
    let index = thisproxy.storage.findIndex(function (x) {
        return x.id === groupid
    });
    console.log(index)
    thisproxy.storage.splice(index, 1);
    delete document.nova_proxys[groupid]
    thisproxy.save();
}




exports.copyGroup = function (groupid) {
    let index = thisproxy.storage.findIndex(function (x) {
        return x.id === groupid
    });
    let proxiesToCopy = []
    thisproxy.storage[index].items.forEach(function (item) {
        proxiesToCopy.push(item.value)
    })
    clipboardContent = proxiesToCopy.join('\n')
    clipboard.writeText(clipboardContent)
    console.log(proxiesToCopy)
}

exports.testGroup = async function (groupid) {
    let index = thisproxy.storage.findIndex(function (x) {
        return x.id === groupid
    });
    var site = await ipcRenderer.invoke('test-proxy-site-select')
    if (site !== "Cancel") {
        for (let i = 0; i < thisproxy.storage[index].items.length; i++) {
            await testProxy(thisproxy.storage[index].items[i], groupid, site)
        }
    }
    

}

async function testProxy(proxy, groupid, site) {
    // SUCCESS call
    try {
        
		//.then( x => x.data)
		var proxyobj = JSON.stringify(proxy.value)
		
		await ipcRenderer.invoke('test-proxy', proxyobj, site).then(function (responseTime) {
			if (responseTime !== 'error') {
				$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1}) > a`).text(responseTime + 'ms')

				if (responseTime < 100) {
					$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1})`).css('color', '#00b3ffcc')
				} else if (responseTime < 300) {
					$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1})`).css('color', '#4effadcc')
				} else if (responseTime < 500) {
					$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1})`).css('color', '#ff9c00')
				} else if (responseTime < 500) {
					$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1})`).css('color', '#ff5e00cc')
				} else {
					$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1})`).css('color', '#ff1100')
				}
			} else {
				$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1})`).css('color', '#ff1100')
				$(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index + 1}) > a`).text("ERROR")
			}
		})
    } catch (error) {
        $(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index})`).text('ERROR')
        $(`#proxy-group-${groupid} > div.proxy-group-container > ul > li:nth-child(${proxy.index})`).css('color', '#ff1100')
        console.log(error)
    }
}

exports.emptyGroup = function (groupid) {
    let index = thisproxy.storage.findIndex(function (x) {
        return x.id === groupid
    });
    console.log(index)
    $(`#proxy-group-${thisproxy.storage[index].id} > div.proxy-group-container > ul`).empty()
    thisproxy.storage[index].items = []
    thisproxy.save();
}

exports.deleteProxy = function (groupid, proxy) {
    let index = thisproxy.storage.findIndex(function (x) {
        return x.id === groupid
    });
    thisproxy.storage.splice(index, 1);
    delete document.nova_proxys[proxyid]
    thisproxy.save();
}

exports.importProxy = function () {
    // work on implementing csv proxy file imports
}

exports.hideModal = function () {
    $(`#new-${ thisproxy.id }-form`)[0].reset();
    $('#proxy-modal').addClass(thisproxy.hiddenClass);
}

exports.showModal = function () {
    $(`#${ thisproxy.id }-modal`).removeClass(thisproxy.hiddenClass);
}
$()
exports.CreateModal = function () {
    $('body').append(`
        <div id="${ thisproxy.id }-modal" class="modal-message-window ${ thisproxy.hiddenClass }">      
            <div class="modal-window-contents" style="max-height: 330px; width: 340px;">
                <div class="modal-window-controls">      
                    <div class="modal-close"></div>
                </div>
                <div class="close-modal" style="z-index:-1;width:100%;height:100%;top:0;left:0;position:fixed;">
                </div>
                <div class="modal-inner-contents">
                    <form id="new-${ thisproxy.id }-form">
						<h3 class="modal-title">Create Proxy Group</h3>
						<p class="modal-message" style="max-width:60%; padding:15px; margin:auto;">Once you create a group, you can add multiple new proxies to each proxy group you create</p>
						<div class="modal-body" class="${ thisproxy.id }-creation-modal">
							<div class="select-group">
							<label for="${ thisproxy.id }-group-name">Group Name</label><br>
							<input id="${ thisproxy.id }-group-name" type="text" name="proxy-group-name" maxlength="20" style="width: 130px; max-width: 130px!important; text-align: center;" placeholder="Nova ISPs">
							<button id="new-${ thisproxy.id }-group-submit" onClick="" class="btn" disabled style="display:block">Create</button>
							</div>     
						</div>
                    </form>
            	</div>
        	</div>  
        </div>
    `)
}

exports.search = function (nameKey, myArray) {
    for (var i = 0; i < myArray.length; i++) {
        if (myArray[i].index === nameKey) {
            return myArray[i];
        }
    }
}

document.nova_proxys = nova_proxys;

$(document).keydown(function (e) {
    if (e.keyCode == ctrlKey || e.keyCode == cmdKey) ctrlDown = true;
}).keyup(function (e) {
    if (e.keyCode == ctrlKey || e.keyCode == cmdKey) ctrlDown = false;
});
}catch(err){
    console.log(err)
}