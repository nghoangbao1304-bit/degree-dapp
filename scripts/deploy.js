const hre = require("hardhat");

async function main() {
  // Lấy Contract Factory (Phải đúng tên class trong file DegreeSystem.sol)
  const DegreeSystem = await hre.ethers.getContractFactory("DegreeSystem");

  console.log("Đang deploy contract, vui lòng chờ...");

  // Bắt đầu deploy
  const degreeSystem = await DegreeSystem.deploy();

  // Chờ xác nhận từ mạng lưới
  await degreeSystem.waitForDeployment();

  console.log("DegreeSystem đã được deploy tới địa chỉ:", await degreeSystem.getAddress());
}

// Xử lý lỗi
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});