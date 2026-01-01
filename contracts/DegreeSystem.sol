// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DegreeSystem {
    address public issuer; // Địa chỉ ví của cơ quan cấp phát (Admin)

    struct Degree {
        string ipfsCid;      // Mã định danh trên IPFS (để tải file về)
        string fileHash;     // Mã băm SHA-256 của nội dung file gốc
        string studentName;  // Tên sinh viên
        uint256 issueDate;   // Thời gian cấp
        bool isValid;        // Trạng thái văn bằng
    }

    // Mapping từ Mã băm -> Thông tin văn bằng
    mapping(string => Degree) public degrees;
    
    // Sự kiện để Frontend lắng nghe
    event DegreeIssued(string indexed fileHash, string studentName, uint256 timestamp);

    modifier onlyIssuer() {
        require(msg.sender == issuer, "Ban khong co quyen cap bang");
        _;
    }

    constructor() {
        issuer = msg.sender; // Người deploy contract là Cơ quan cấp phát
    }

    // Chức năng: Cấp bằng (Lưu Hash + CID lên Blockchain)
    function issueDegree(
        string memory _ipfsCid, 
        string memory _fileHash, 
        string memory _studentName
    ) public onlyIssuer {
        require(degrees[_fileHash].issueDate == 0, "Van bang nay da ton tai");

        degrees[_fileHash] = Degree({
            ipfsCid: _ipfsCid,
            fileHash: _fileHash,
            studentName: _studentName,
            issueDate: block.timestamp,
            isValid: true
        });

        emit DegreeIssued(_fileHash, _studentName, block.timestamp);
    }

    // Chức năng: Xác thực (Lấy thông tin từ Hash)
    function verifyDegree(string memory _fileHash) public view returns (string memory, string memory, string memory, uint256, bool) {
        Degree memory d = degrees[_fileHash];
        require(d.issueDate != 0, "Khong tim thay van bang");
        return (d.ipfsCid, d.fileHash, d.studentName, d.issueDate, d.isValid);
    }
}