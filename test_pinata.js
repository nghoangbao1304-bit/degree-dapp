const axios = require('axios');
const FormData = require('form-data'); // Cần cài: npm install form-data (nếu chưa có thì bỏ qua dòng này dùng cách dưới)

// 👇 DÁN JWT MỚI CỦA BẠN VÀO ĐÂY (Nhớ giữ nguyên dấu ngoặc kép)
const JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI5ZjQwMzM3NC0wOGU0LTQyNzAtOTQyYS1jZGVlNWJlZTI0YTIiLCJlbWFpbCI6Im5ndXllbm5hbXhxY0BnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiZmU0NWE3ZWVmMTkxNWNmNWQwMjciLCJzY29wZWRLZXlTZWNyZXQiOiJiMTk2YTE4OGUzNjhkNTJhNGU2NDc5N2E5NGU3YTk4NGU4MWEzMWU0MmNhZDhlMGU0ZDg3MjZiMWNiNmM2NmY0IiwiZXhwIjoxNzk4NDQxMjE3fQ.qAQSmcxXnve-nfSLGTB_T3GrPq6blS_SDEJliaQQDcY"; 

async function testAuth() {
    try {
        console.log("dang test ket noi voi Pinata...");
        const res = await axios.get("https://api.pinata.cloud/data/testAuthentication", {
            headers: {
                Authorization: `Bearer ${JWT}`
            }
        });
        console.log("✅ KẾT NỐI THÀNH CÔNG! Chìa khóa chuẩn.");
        console.log("Message:", res.data.message);
    } catch (error) {
        console.log("❌ KẾT NỐI THẤT BẠI. Lỗi:", error.response ? error.response.status : error.message);
        if (error.response && error.response.status === 401) {
            console.log("👉 Nguyên nhân: JWT vẫn sai hoặc chưa lưu. Hãy copy lại kỹ hơn.");
        }
    }
}

testAuth();