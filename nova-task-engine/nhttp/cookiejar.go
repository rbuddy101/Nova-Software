package nhttp

import (
	"strings"
)

type CookieJar struct {
	Cookies map[string]string
}

func (c *NhttpClient) processCookies(resp *NhttpResp) {
	if c.Jar.Cookies == nil {
		c.Jar.Cookies = make(map[string]string)
	}
	if resp.Headers["Set-Cookie"] == nil {
		resp.Cookies = c.Jar.GetCookies()
		return
	}
	for _, cook := range resp.Headers["Set-Cookie"] {
		parts := strings.Split(cook, ";")

		cookie := parts[0]
		nameI := strings.Index(cookie, "=")
		if nameI == -1 {
			continue
		}
		name := cookie[:nameI]
		value := cookie[nameI+1:]

		if name != "" && value != "" && value != `""` && value != "undefined" {
			c.Jar.Cookies[name] = value
			// log.Println("added cookie:", name, value)
		}
	}
	resp.Cookies = c.Jar.GetCookies()
}
func (jar *CookieJar) ImportCookies(cookies string) {
	if jar.Cookies == nil {
		jar.Cookies = make(map[string]string)
	}
	parts := strings.Split(cookies, ";")
	for _, cookie := range parts {
		nameI := strings.Index(cookie, "=")
		if nameI == -1 {
			continue
		}
		name := cookie[:nameI]
		value := cookie[nameI+1:]

		if value != "" && value != `""` {
			jar.Cookies[name] = value
			// log.Println("added cookie:", name, value)
		}
	}
}
func FindMatch(cookies string, name string) string {
	match := ""
	parts := strings.Split(cookies, ";")
	for _, cookie := range parts {
		nameI := strings.Index(cookie, "=")
		if nameI == -1 {
			continue
		}
		// look for match
		if strings.Contains(cookie[:nameI], name) {
			// set match as value
			match = cookie[nameI+1:]
		}
	}
	return match
}
func (jar CookieJar) GetCookies() string {
	cookies := ""
	for name, value := range jar.Cookies {
		if value != "" && value != `""` {
			cookies += name + "=" + value + "; "
		}
	}
	return strings.TrimSpace(cookies)
}
