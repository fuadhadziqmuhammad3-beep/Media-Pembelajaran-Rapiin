package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// CORS mengizinkan frontend (React) di alamat yang terdaftar untuk memanggil API.
// Token dikirim lewat header Authorization (bukan cookie), jadi kredensial tidak diaktifkan.
func CORS(origin []string) gin.HandlerFunc {
	izin := make(map[string]bool, len(origin))
	for _, o := range origin {
		izin[o] = true
	}

	return func(c *gin.Context) {
		asal := c.GetHeader("Origin")
		h := c.Writer.Header()
		h.Add("Vary", "Origin")

		if asal != "" && izin[asal] {
			h.Set("Access-Control-Allow-Origin", asal)
			h.Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			h.Set("Access-Control-Max-Age", "43200")
		}

		// Permintaan "preflight" dijawab di sini dan tidak diteruskan ke route
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

// BatasBody membatasi ukuran isi permintaan JSON. Unggahan berkas (multipart)
// dilewati karena handler unggah gambar punya batasnya sendiri.
func BatasBody(maks int64) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !strings.HasPrefix(c.GetHeader("Content-Type"), "multipart/") {
			c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maks)
		}
		c.Next()
	}
}