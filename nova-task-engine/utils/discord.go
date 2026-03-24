package utils

import (
	"bytes"
	"encoding/json"
	"io/ioutil"
	"log"
	"net/http"
	"strconv"
)

var disurl = ""
var footer = Footer{
	Text:    "Nova Is Still Alive",
	IconUrl: "https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png",
}

func Checkout(pid int64, profile string, timestamp string, rtype string, hook string) {
	color := "5177260"
	if rtype != "Initial" {
		color = "16711680"
	}
	embed := Embed{
		Color: color,
		Title: "Checkout Success",
		Url:   "",
		Thumbnail: Thumbnail{
			Url: "https://example.com/placeholder-product.png",
		},
		Fields: []Field{
			{
				Name:   "Profile",
				Value:  profile,
				Inline: true,
			},
			{
				Name:   "PID",
				Value:  strconv.Itoa(int(pid)),
				Inline: true,
			},
			{
				Name:   "Timestamp",
				Value:  timestamp,
				Inline: true,
			},
		},
		Footer: footer,
	}
	msg := DiscordMessage{
		Username: "Scotty Success",
		Embeds:   []Embed{embed},
	}
	sendHook(hook, msg)
}
func sendHook(url string, message DiscordMessage) error {
	// sanitization check
	if url == "" {
		return nil
	}
	payload := new(bytes.Buffer)
	err := json.NewEncoder(payload).Encode(message)
	if err != nil {
		return err
	}

	resp, err := http.Post(url, "application/json", payload)
	if err != nil {
		return err
	}

	if resp.StatusCode != 200 && resp.StatusCode != 204 {
		defer resp.Body.Close()
		log.Println("Discord webhook failed - status:", resp.StatusCode, "err:", err, "wh:", url)
		responseBody, err := ioutil.ReadAll(resp.Body)
		if err != nil {
			return err
		}
		log.Println("Discord webhook failed - status:", resp.StatusCode, "body:", string(responseBody), "wh:", url)
		return nil
	}

	return nil
}

type DiscordMessage struct {
	Username  string  `json:"username,omitempty"`
	AvatarUrl string  `json:"avatar_url,omitempty"`
	Content   string  `json:"content,omitempty"`
	Embeds    []Embed `json:"embeds,omitempty"`
}

type Embed struct {
	Title       string    `json:"title,omitempty"`
	Url         string    `json:"url,omitempty"`
	Description string    `json:"description,omitempty"`
	Color       string    `json:"color,omitempty"`
	Author      Author    `json:"author,omitempty"`
	Fields      []Field   `json:"fields,omitempty"`
	Thumbnail   Thumbnail `json:"thumbnail,omitempty"`
	Image       Image     `json:"image,omitempty"`
	Footer      Footer    `json:"footer,omitempty"`
}

type Author struct {
	Name    string `json:"name,omitempty"`
	Url     string `json:"url,omitempty"`
	IconUrl string `json:"icon_url,omitempty"`
}

type Field struct {
	Name   string `json:"name,omitempty"`
	Value  string `json:"value,omitempty"`
	Inline bool   `json:"inline,omitempty"`
}

type Thumbnail struct {
	Url string `json:"url,omitempty"`
}

type Image struct {
	Url string `json:"url,omitempty"`
}

type Footer struct {
	Text    string `json:"text,omitempty"`
	IconUrl string `json:"icon_url,omitempty"`
}
