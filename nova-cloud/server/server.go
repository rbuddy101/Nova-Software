package server

// import (
// 	"github.com/gin-gonic/gin"
// )

// func StartServer() {
// 	r := gin.Default()
// 	r.POST("/updatecloudacc-1982763", updateAccount)
// 	r.Run() // listen and serve on 0.0.0.0:8080 (for windows "localhost:8080")
// }

// func updateAccount(c *gin.Context) {
// 	subId := c.PostForm("subId")
// 	if subId == "" {
// 		c.JSON(400, gin.H{
// 			"success": false,
// 		})
// 		return
// 	}
// 	main.AddUpdateAccount(subId, false)
// 	c.JSON(200, gin.H{
// 		"success": true,
// 	})
// }
