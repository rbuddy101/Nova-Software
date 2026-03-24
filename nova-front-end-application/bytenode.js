const path = require('path')
const bytenode = require('bytenode')
const v8 = require('v8')
const glob = require('glob')
const fs = require('fs')
v8.setFlagsFromString('--no-lazy --no-flush-bytecode')

var src = '.'
var out = 'out'
glob(src + '/**/*.js', function (er, files) {
	for (let i = 0; i < files.length; i++) {
		try {
			let currDir = files[i]
			if (currDir.includes('node_modules') || currDir.includes('site-login.js') || currDir.includes('start.js'))
				continue

			let relativeArr = './' + files[i]
			let newFile = `./${out}/` + files[i].replace('.js', '.jsc')

			
			bytenode.compileFile({
				filename: relativeArr,
				output: newFile,
				compress: true,
			})
			fs.unlinkSync(relativeArr)
			console.log(`Build success! File: ` + newFile)

		} catch (err) {
			let currDir = files[i]
			console.log(
				`❌ A build error has occurred! Error: ` +
				err +
				'\nFile: ' +
				currDir
			)
		}
	}
})