package main

import (
	"io"
	"net/http"
	"strings"
	"time"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/ordinary-slow-operation" || strings.Contains(r.URL.Path, "/Builder/") || strings.Contains(r.URL.Path, "/file/upload/") {
			time.Sleep(300 * time.Millisecond)
		}
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(r.URL.RequestURI()))
		if r.Method == "POST" {
			data, _ := io.ReadAll(r.Body)
			w.Write(append([]byte("|"), data...))
		}
	})
	if err := http.ListenAndServe("127.0.0.1:18080", nil); err != nil {
		panic(err)
	}
}
