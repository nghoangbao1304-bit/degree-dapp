import React, { useState } from "react";
import { ethers } from "ethers";
import axios from "axios";

import DegreeSystemABI from "./DegreeSystemABI.json"; 

const CONTRACT_ADDRESS = "";

const PINATA_JWT = ""; 

const ALCHEMY_API_URL = "";

function App() {
  const [file, setFile] = useState(null);
  const [studentName, setStudentName] = useState("");
  const [status, setStatus] = useState("");
  const [verificationResult, setVerificationResult] = useState(null);
  
  const [logs, setLogs] = useState([]);

  const [testHash, setTestHash] = useState("");
  const [isAutoTesting, setIsAutoTesting] = useState(false);
  const [testCount, setTestCount] = useState(50);

  
  const calculateFileHash = async (fileData) => {
    if (!fileData) return "";
    try {
      const buffer = await fileData.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const hash = ethers.sha256(bytes); 
      return hash.substring(2); 
    } catch (error) {
      console.error("Lỗi tính Hash:", error);
      return "";
    }
  };

  const uploadToPinata = async (fileToUpload) => {
    const formData = new FormData();
    formData.append("file", fileToUpload);
    try {
      const res = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
        headers: { Authorization: `Bearer ${PINATA_JWT}`, "Content-Type": "multipart/form-data" },
      });
      return res.data.IpfsHash;
    } catch (error) {
      console.error("Lỗi Pinata:", error);
      throw new Error("Lỗi Upload IPFS.");
    }
  };

  const addLog = (action, name, hash, latency, breakdown, gasUsed, gasCost) => {
    const newLog = {
      id: Date.now() + Math.random(), 
      timestamp: new Date().toLocaleTimeString(),
      action: action,
      studentName: name,
      fileHash: hash.substring(0, 10) + "...",
      latency: latency,
      breakdown: breakdown, 
      gasUsed: gasUsed,
      gasCost: gasCost
    };
    setLogs(prevLogs => [newLog, ...prevLogs]);
  };

  const exportToCSV = () => {
    if (logs.length === 0) return alert("Chưa có dữ liệu!");
    const headers = ["STT,Thoi Gian,Hanh Dong,Ten SV,Chi Tiet (ms),Tong Do Tre (ms),Gas Used,Chi Phi (ETH)"];
    const rows = logs.map(log => 
      `${log.id},${log.timestamp},${log.action},${log.studentName},"${log.breakdown}",${log.latency},${log.gasUsed},${log.gasCost}`
    );
    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "baocao_blockchain_chitiet.csv");
    document.body.appendChild(link);
    link.click();
  };

  const handleIssueDegree = async () => {
    if (!window.ethereum) return alert("Cài MetaMask đi bạn!");
    if (!file || !studentName) return alert("Nhập đủ thông tin nhé!");

    setStatus("Đang xử lý...");
    
    const totalStart = performance.now();

    try {
      const t1 = performance.now();
      const fileHash = await calculateFileHash(file);
      const t2 = performance.now();
      const timeClient = (t2 - t1).toFixed(0);

      console.log(`Thời gian băm file: ${timeClient} ms`);

      const t3 = performance.now();
      const cid = await uploadToPinata(file);
      const t4 = performance.now();
      const timeIPFS = (t4 - t3).toFixed(0);

      console.log(`Thời gian Upload IPFS: ${timeIPFS} ms`);

      // Chuẩn bị Blockchain
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, DegreeSystemABI.abi, signer);

      // 3. Đo thời gian Blockchain
      const t5 = performance.now();
      const tx = await contract.issueDegree(cid, fileHash, studentName);
      setStatus("Đang đào block...");
      
      const receipt = await tx.wait();
      const t6 = performance.now();
      const timeBlockchain = (t6 - t5).toFixed(0);

      console.log(`Thời gian Blockchain: ${timeBlockchain} ms`);
      
      // Tổng kết
      const totalEnd = performance.now();
      const totalLatency = (totalEnd - totalStart).toFixed(2);
      const gasUsed = receipt.gasUsed.toString();
      const gasCostEth = ethers.formatEther(receipt.fee);

      setStatus(`Thành công! Tổng: ${totalLatency}ms`);
      
      // Chuỗi chi tiết để hiện trong bảng
      const breakdownStr = `Client: ${timeClient} | IPFS: ${timeIPFS} | Chain: ${timeBlockchain}`;

      addLog("CẤP BẰNG (Write)", studentName, fileHash, totalLatency, breakdownStr, gasUsed, gasCostEth);
      alert(`Xong! Hash: ${fileHash}`);

    } catch (error) {
      console.error(error);
      setStatus("Lỗi: " + (error.reason || error.message));
    }
  };

  const handleVerifyDegree = async (fileToCheck) => {
    if (!fileToCheck) return;
    setStatus("🔍 Đang kiểm tra...");
    setVerificationResult(null);

    const totalStart = performance.now();

    try {
      const t1 = performance.now();
      const currentFileHash = await calculateFileHash(fileToCheck);
      const t2 = performance.now();
      const timeClient = (t2 - t1).toFixed(0);

      const provider = new ethers.JsonRpcProvider(ALCHEMY_API_URL);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, DegreeSystemABI.abi, provider);

      const t3 = performance.now();
      const data = await contract.verifyDegree(currentFileHash);
      const t4 = performance.now();
      const timeChain = (t4 - t3).toFixed(0);

      const totalEnd = performance.now();
      const totalLatency = (totalEnd - totalStart).toFixed(2);

      setVerificationResult({
        isValid: true,
        studentName: data[2],
        ipfsCid: data[0],
        blockchainHash: data[1],
        inputHash: currentFileHash
      });
      setStatus("Hợp lệ.");
      
      const breakdownStr = `Client: ${timeClient} | Chain: ${timeChain}`;
      addLog("XÁC MINH (Read)", data[2], currentFileHash, totalLatency, breakdownStr, "0", "0");

    } catch (error) {
      const totalEnd = performance.now();
      setVerificationResult({ isValid: false });
      setStatus("Không hợp lệ!");
      addLog("XÁC MINH (Fail)", "Unknown", "Error", (totalEnd - totalStart).toFixed(2), "Fail", "0", "0");
    }
  };

  const runAutoTest = async () => {
    if (!testHash) return alert("Vui lòng nhập mã Hash để test!");
    if (testCount <= 0) return alert("Số lượng test phải lớn hơn 0");

    setIsAutoTesting(true);
    setStatus(`Đang bắn ${testCount} request đồng thời...`);

    const provider = new ethers.JsonRpcProvider(ALCHEMY_API_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, DegreeSystemABI.abi, provider);

    let tempLogs = [];
    let successCount = 0;
    let failCount = 0;

    const startTime = performance.now();
    const promises = [];

    for (let i = 0; i < testCount; i++) {
      const p = (async (idx) => {
        const start = performance.now();
        try {
          await contract.verifyDegree(testHash);
          const end = performance.now();
          successCount++;
          tempLogs.push({
            id: Date.now() + Math.random(),
            timestamp: new Date().toLocaleTimeString(),
            action: `AUTO #${idx + 1}`,
            studentName: "Test OK",
            fileHash: "Success",
            latency: (end - start).toFixed(0),
            breakdown: "Auto Mode",
            gasUsed: "-",
            gasCost: "-"
          });
        } catch (e) {
          failCount++;
          tempLogs.push({
            id: Date.now() + Math.random(),
            timestamp: new Date().toLocaleTimeString(),
            action: `AUTO #${idx + 1}`,
            studentName: "FAILED",
            fileHash: "Error",
            latency: "Timeout",
            breakdown: "Error",
            gasUsed: "-",
            gasCost: "-"
          });
        }
      })(i);
      promises.push(p);
    }

    await Promise.all(promises);
    const endTime = performance.now();
    const totalTimeInSeconds = (endTime - startTime) / 1000;
    const tps = (testCount / totalTimeInSeconds).toFixed(2);

    setLogs(prevLogs => [...tempLogs, ...prevLogs]);
    
    const msg = `TEST XONG!\n- Tổng: ${testCount}\n- Thành công: ${successCount}\n- Thất bại: ${failCount}\n- Thời gian: ${totalTimeInSeconds.toFixed(2)}s\n👉 TPS: ${tps} req/s`;
    
    setStatus(`TPS: ${tps}`);
    setIsAutoTesting(false);
    alert(msg);
  };

  return (
    <div style={{ padding: "30px", fontFamily: "Arial", maxWidth: "1000px", margin: "0 auto" }}>
      <h1 style={{ textAlign: "center" }}>🎓 Hệ Thống Quản Lý Văn Bằng</h1>

      {/* 1. CẤP BẰNG */}
      <div style={{ background: "#f8f9fa", padding: "20px", marginBottom: "20px", borderRadius: "8px", border: "1px solid #ddd" }}>
        <h2 style={{ color: "#28a745" }}>1. Cấp bằng (Issuer)</h2>
        <input type="text" placeholder="Tên sinh viên" onChange={(e) => setStudentName(e.target.value)} style={{ padding: "8px", marginRight: "10px" }} />
        <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        <br /><br />
        <button onClick={handleIssueDegree} style={{ padding: "10px 20px", background: "#28a745", color: "white", border: "none", cursor: "pointer" }}>🚀 Cấp Bằng</button>
        <p><strong>Trạng thái:</strong> {status}</p>
      </div>

      {/* 2. XÁC MINH */}
      <div style={{ background: "#e9ecef", padding: "20px", marginBottom: "20px", borderRadius: "8px", border: "1px solid #ddd" }}>
        <h2 style={{ color: "#007bff" }}>2. Xác minh (Verifier)</h2>
        <input type="file" onChange={(e) => handleVerifyDegree(e.target.files[0])} />
        {verificationResult && (
          <div style={{ marginTop: "15px", padding: "10px", background: verificationResult.isValid ? "#d4edda" : "#f8d7da" }}>
            {verificationResult.isValid ? <h3 style={{color:"green"}}>✅ HỢP LỆ: {verificationResult.studentName}</h3> : <h3 style={{color:"red"}}>❌ GIẢ MẠO</h3>}
          </div>
        )}
      </div>

      {/* 3. AUTO TEST */}
      <div style={{ background: "#fff3cd", padding: "20px", marginBottom: "20px", borderRadius: "8px", border: "1px solid #ffeeba" }}>
        <h2 style={{ color: "#856404" }}>3. Auto Test Hiệu Năng (TPS)</h2>
        <div style={{ marginBottom: "10px" }}>
            <label>Mã Hash cần test:</label>
            <input 
              type="text" 
              placeholder="Paste mã Hash vào đây..." 
              value={testHash}
              onChange={(e) => setTestHash(e.target.value)} 
              style={{ width: "100%", padding: "8px", marginTop: "5px" }}
            />
        </div>
        <div style={{ marginBottom: "15px" }}>
            <label>Số lượng Request (Load): </label>
            <input 
                type="number" 
                value={testCount}
                onChange={(e) => setTestCount(Number(e.target.value))}
                style={{ width: "80px", padding: "8px", marginLeft: "10px" }}
            />
        </div>
        <button onClick={runAutoTest} disabled={isAutoTesting} style={{ padding: "10px 20px", background: "#ffc107", border: "none", cursor: "pointer", fontWeight: "bold" }}>
          {isAutoTesting ? "⏳ Đang chạy Stress Test..." : "⚡ BẮT ĐẦU TEST"}
        </button>
      </div>

      {/* 4. BẢNG DỮ LIỆU */}
      <div style={{ border: "2px dashed #6c757d", padding: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <h3>4. Bảng Số Liệu Chi Tiết</h3>
          <button onClick={exportToCSV} style={{ padding: "8px 15px", background: "#6c757d", color: "white", border: "none", cursor: "pointer" }}>⬇️ Xuất Excel</button>
        </div>
        <table style={{ width: "100%", marginTop: "10px", borderCollapse: "collapse", fontSize: "14px" }}>
          <thead>
            <tr style={{ background: "#eee", textAlign: "left" }}>
              <th style={{padding:"8px"}}>Hành Động</th>
              <th>Tên SV</th>
              <th>Chi Tiết (Client | IPFS | Chain)</th>
              <th>Tổng Độ Trễ</th>
              <th>Phí Gas (ETH)</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} style={{ borderBottom: "1px solid #ddd" }}>
                <td style={{padding:"8px", color: log.action.includes("Write") ? "green" : "blue", fontWeight: "bold"}}>{log.action}</td>
                <td>{log.studentName}</td>
                <td style={{fontFamily: "monospace", color: "#555"}}>{log.breakdown}</td>
                <td style={{fontWeight: "bold"}}>{log.latency} ms</td>
                <td>{log.gasCost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;