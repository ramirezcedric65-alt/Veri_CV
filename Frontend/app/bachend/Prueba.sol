// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title SkillVerification
 * @dev Contrato para verificación de habilidades laborales mediante firmas de wallet
 * Cada verificación es una prueba verificable almacenada en blockchain (Arbitrum)
 * @notice Identidades opcionales mediante ENS, metadata en IPFS, y firmas EIP-712
 */
contract SkillVerification {
    
    // Estructura para almacenar una verificación de habilidad
    struct Verification {
        address verifier;           // Wallet que verifica la habilidad
        address verified;           // Wallet de la persona verificada
        string skill;               // Habilidad verificada (ej: "configurar routers")
        uint256 timestamp;          // Timestamp de la verificación
        string details;             // Detalles adicionales opcionales
        string ipfsHash;           // Hash IPFS para metadata/evidencia (fotos, PDFs, links)
        bool revoked;               // Si la verificación fue revocada
    }
    
    // EIP-712 Domain Separator
    bytes32 public DOMAIN_SEPARATOR;
    
    // EIP-712 Type Hash para Verification
    bytes32 public constant VERIFICATION_TYPEHASH = keccak256(
        "Verification(address verifier,address verified,string skill,uint256 timestamp,string details,string ipfsHash)"
    );
    
    // Mapeo para prevenir replay attacks con EIP-712
    mapping(bytes32 => bool) public usedSignatures;

    // Mapeo de ID de verificación a la estructura Verification
    mapping(uint256 => Verification) public verifications;
    
    // Contador de verificaciones
    uint256 public verificationCount;
    
    // Mapeo de wallet verificada => array de IDs de verificaciones
    mapping(address => uint256[]) public verificationsByWallet;
    
    // Mapeo de wallet verificadora => array de IDs de verificaciones que ha hecho
    mapping(address => uint256[]) public verificationsByVerifier;
    
    // Mapeo opcional: wallet => nombre ENS
    mapping(address => string) public ensNames;
    
    // Interfaz para resolver ENS (opcional)
    // Usuarios pueden usar ENS lookup off-chain, esto es solo para almacenamiento
    address public ensResolver;
    
    // Constructor para inicializar EIP-712 Domain Separator
    constructor() {
        uint256 chainId;
        assembly {
            chainId := chainid()
        }
        
        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256(bytes("SkillVerification")),
                keccak256(bytes("1")),
                chainId,
                address(this)
            )
        );
    }
    
    // Eventos
    event SkillVerified(
        uint256 indexed verificationId,
        address indexed verifier,
        address indexed verified,
        string skill,
        uint256 timestamp,
        string details,
        string ipfsHash
    );
    
    event VerificationWithEIP712(
        uint256 indexed verificationId,
        address indexed verifier,
        address indexed verified,
        bytes32 signatureHash
    );
    
    event VerificationRevoked(
        uint256 indexed verificationId,
        address indexed revoker,
        uint256 timestamp
    );
    
    event ENSNameSet(
        address indexed wallet,
        string ensName
    );

    /**
     * @dev Verifica una habilidad de otra persona
     * @param verifiedWallet Dirección de la wallet de la persona verificada
     * @param skill Habilidad que se está verificando
     * @param details Detalles adicionales sobre la verificación (opcional)
     * @param ipfsHash Hash IPFS para metadata/evidencia (opcional: fotos, PDFs, links)
     */
    function verifySkill(
        address verifiedWallet,
        string memory skill,
        string memory details,
        string memory ipfsHash
    ) public returns (uint256) {
        require(verifiedWallet != address(0), "Invalid wallet address");
        require(verifiedWallet != msg.sender, "Cannot verify yourself");
        require(bytes(skill).length > 0, "Skill cannot be empty");
        
        verificationCount++;
        
        Verification memory newVerification = Verification({
            verifier: msg.sender,
            verified: verifiedWallet,
            skill: skill,
            timestamp: block.timestamp,
            details: details,
            ipfsHash: ipfsHash,
            revoked: false
        });
        
        verifications[verificationCount] = newVerification;
        verificationsByWallet[verifiedWallet].push(verificationCount);
        verificationsByVerifier[msg.sender].push(verificationCount);
        
        emit SkillVerified(
            verificationCount,
            msg.sender,
            verifiedWallet,
            skill,
            block.timestamp,
            details,
            ipfsHash
        );
        
        return verificationCount;
    }
    
    /**
     * @dev Verifica una habilidad usando EIP-712 typed data signing
     * Previene replay attacks y estandariza las firmas
     * @param verifier Dirección del verificador que firmó
     * @param verifiedWallet Dirección de la wallet verificada
     * @param skill Habilidad verificada
     * @param timestamp Timestamp de la verificación
     * @param details Detalles adicionales
     * @param ipfsHash Hash IPFS para metadata/evidencia
     * @param v, r, s Componentes de la firma ECDSA
     */
    function verifySkillWithEIP712(
        address verifier,
        address verifiedWallet,
        string memory skill,
        uint256 timestamp,
        string memory details,
        string memory ipfsHash,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) public returns (uint256) {
        require(verifiedWallet != address(0), "Invalid wallet address");
        require(verifiedWallet != verifier, "Cannot verify yourself");
        require(bytes(skill).length > 0, "Skill cannot be empty");
        require(block.timestamp >= timestamp, "Timestamp in future");
        require(block.timestamp <= timestamp + 1 days, "Signature expired"); // Válido por 1 día
        
        // Construir el hash del mensaje EIP-712
        bytes32 structHash = keccak256(
            abi.encode(
                VERIFICATION_TYPEHASH,
                verifier,
                verifiedWallet,
                keccak256(bytes(skill)),
                timestamp,
                keccak256(bytes(details)),
                keccak256(bytes(ipfsHash))
            )
        );
        
        bytes32 hash = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash)
        );
        
        // Verificar que no se haya usado esta firma antes (replay protection)
        require(!usedSignatures[hash], "Signature already used");
        usedSignatures[hash] = true;
        
        // Recuperar la dirección del firmante
        address signer = ecrecover(hash, v, r, s);
        require(signer == verifier && signer != address(0), "Invalid signature");
        
        verificationCount++;
        
        Verification memory newVerification = Verification({
            verifier: verifier,
            verified: verifiedWallet,
            skill: skill,
            timestamp: timestamp,
            details: details,
            ipfsHash: ipfsHash,
            revoked: false
        });
        
        verifications[verificationCount] = newVerification;
        verificationsByWallet[verifiedWallet].push(verificationCount);
        verificationsByVerifier[verifier].push(verificationCount);
        
        emit SkillVerified(
            verificationCount,
            verifier,
            verifiedWallet,
            skill,
            timestamp,
            details,
            ipfsHash
        );
        
        emit VerificationWithEIP712(verificationCount, verifier, verifiedWallet, hash);
        
        return verificationCount;
    }

    /**
     * @dev Revoca una verificación que previamente se hizo
     * @param verificationId ID de la verificación a revocar
     */
    function revokeVerification(uint256 verificationId) public {
        require(verificationId > 0 && verificationId <= verificationCount, "Invalid verification ID");
        require(verifications[verificationId].verifier == msg.sender, "Only verifier can revoke");
        require(!verifications[verificationId].revoked, "Already revoked");
        
        verifications[verificationId].revoked = true;
        
        emit VerificationRevoked(verificationId, msg.sender, block.timestamp);
    }

    /**
     * @dev Establece un nombre ENS opcional para una wallet
     * @param wallet Dirección de la wallet
     * @param ensName Nombre ENS (ej: "cedric.eth")
     */
    function setENSName(address wallet, string memory ensName) public {
        require(wallet == msg.sender, "Can only set your own ENS name");
        require(bytes(ensName).length > 0, "ENS name cannot be empty");
        
        ensNames[wallet] = ensName;
        
        emit ENSNameSet(wallet, ensName);
    }

    /**
     * @dev Obtiene todas las verificaciones de una wallet
     * @param wallet Dirección de la wallet
     * @return Array de IDs de verificaciones
     */
    function getVerificationsByWallet(address wallet) public view returns (uint256[] memory) {
        return verificationsByWallet[wallet];
    }

    /**
     * @dev Obtiene todas las verificaciones hechas por una wallet
     * @param verifier Dirección del verificador
     * @return Array de IDs de verificaciones
     */
    function getVerificationsByVerifier(address verifier) public view returns (uint256[] memory) {
        return verificationsByVerifier[verifier];
    }

    /**
     * @dev Obtiene los detalles de una verificación específica
     * @param verificationId ID de la verificación
     * @return Estructura Verification completa
     */
    function getVerification(uint256 verificationId) public view returns (Verification memory) {
        require(verificationId > 0 && verificationId <= verificationCount, "Invalid verification ID");
        return verifications[verificationId];
    }

    /**
     * @dev Obtiene todas las verificaciones activas (no revocadas) de una wallet
     * @param wallet Dirección de la wallet
     * @return Array de estructuras Verification activas
     */
    function getActiveVerifications(address wallet) public view returns (Verification[] memory) {
        uint256[] memory allIds = verificationsByWallet[wallet];
        uint256 activeCount = 0;
        
        // Contar verificaciones activas
        for (uint256 i = 0; i < allIds.length; i++) {
            if (!verifications[allIds[i]].revoked) {
                activeCount++;
            }
        }
        
        // Crear array con solo verificaciones activas
        Verification[] memory active = new Verification[](activeCount);
        uint256 index = 0;
        
        for (uint256 i = 0; i < allIds.length; i++) {
            if (!verifications[allIds[i]].revoked) {
                active[index] = verifications[allIds[i]];
                index++;
            }
        }
        
        return active;
    }
    

    /**
     * @dev Verifica si una wallet tiene una habilidad verificada
     * @param wallet Dirección de la wallet
     * @param skill Habilidad a verificar
     * @return true si tiene al menos una verificación activa de esa habilidad
     */
    function hasVerifiedSkill(address wallet, string memory skill) public view returns (bool) {
        uint256[] memory allIds = verificationsByWallet[wallet];
        
        for (uint256 i = 0; i < allIds.length; i++) {
            Verification memory v = verifications[allIds[i]];
            if (!v.revoked && 
                keccak256(bytes(v.skill)) == keccak256(bytes(skill))) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * @dev Obtiene el nombre ENS de una wallet (si está configurado)
     * @param wallet Dirección de la wallet
     * @return Nombre ENS o string vacío
     * @notice Esta función solo devuelve nombres ENS almacenados localmente
     * Para resolver ENS reales desde la blockchain, usa lookup off-chain
     */
    function getENSName(address wallet) public view returns (string memory) {
        return ensNames[wallet];
    }
    
    /**
     * @dev Obtiene el hash del dominio EIP-712
     * @return DOMAIN_SEPARATOR bytes32
     */
    function getDomainSeparator() public view returns (bytes32) {
        return DOMAIN_SEPARATOR;
    }
    
    /**
     * @dev Verifica si una firma EIP-712 ya fue usada (replay protection)
     * @param signatureHash Hash de la firma a verificar
     * @return true si ya fue usada
     */
    function isSignatureUsed(bytes32 signatureHash) public view returns (bool) {
        return usedSignatures[signatureHash];
    }

    /**
     * @dev Obtiene estadísticas de una wallet
     * @param wallet Dirección de la wallet
     * @return totalVerifications Total de verificaciones recibidas
     * @return activeVerifications Total de verificaciones activas (no revocadas)
     */
    function getWalletStats(address wallet) public view returns (uint256 totalVerifications, uint256 activeVerifications) {
        uint256[] memory ids = verificationsByWallet[wallet];
        totalVerifications = ids.length;
        
        for (uint256 i = 0; i < ids.length; i++) {
            if (!verifications[ids[i]].revoked) {
                activeVerifications++;
            }
        }
        
        return (totalVerifications, activeVerifications);
    }
}