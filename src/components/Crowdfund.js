import React, { useState, useRef } from "react";
import { ethers } from "ethers";

function Crowdfund() {
  const [balance, setBalance] = useState("0");
  const [yourBalance, setYourBalance] = useState("0");
  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const contractAddress = "0x43f6101505BCA7eF2E6bBb330bEb121513E19b99";

  // FIX: Persist instances using useRef
  const providerRef = useRef(null);
  const signerRef = useRef(null);
  const contractRef = useRef(null);

  const abi = [
    "function setFund() payable",
    "function checkAllFunds() view returns (uint256)",
    "function checkYourFunds(address) view returns (uint256)",
    "function withdrawlAll() returns (bool)",
    "function goalAmount() view returns (uint256)",
    "function endTime() view returns (uint256)",
    "function isStarted() view returns (bool)"
  ];

  // Connect Wallet
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });

      providerRef.current = new ethers.BrowserProvider(window.ethereum);
      signerRef.current = await providerRef.current.getSigner();
      const userAddress = await signerRef.current.getAddress();

      contractRef.current = new ethers.Contract(
        contractAddress,
        abi,
        signerRef.current
      );

      setAccount(userAddress);
      await updateBalances(userAddress);

      setMessage("Wallet connected successfully!");
    } catch (err) {
      setError("Failed to connect: " + (err.message || "User rejected"));
    } finally {
      setLoading(false);
    }
  };

  // Update Balances
  const updateBalances = async (addr) => {
    if (!contractRef.current) return;

    try {
      const total = await contractRef.current.checkAllFunds();
      const yours = await contractRef.current.checkYourFunds(addr || account);

      setBalance(ethers.formatEther(total));
      setYourBalance(ethers.formatEther(yours));
    } catch (err) {
      console.error(err);
    }
  };

  // Donate
  const donate = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (!contractRef.current) {
      setError("Contract not initialized. Please connect wallet.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("Sending donation...");

    try {
      const tx = await contractRef.current.setFund({
        value: ethers.parseEther(amount),
      });

      await tx.wait();

      setMessage(`Donated ${amount} ETH successfully!`);
      setAmount("");
      await updateBalances();
    } catch (err) {
      setError("Donation failed: " + (err.reason || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Withdraw (Owner)
  const withdrawAll = async () => {
    setLoading(true);
    setMessage("Withdrawing all funds...");

    try {
      const tx = await contractRef.current.withdrawlAll();
      await tx.wait();

      setMessage("All funds withdrawn!");
      await updateBalances();
    } catch (err) {
      setError("Withdraw failed: " + (err.reason || err.message));
    } finally {
      setLoading(false);
    }
  };

  const shortenAddress = (addr) =>
    addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "Not connected";

  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: "#f4f4ff", minHeight: "100vh", padding: "20px" }}>
      {/* Navbar */}
      <nav style={{ background: "#6a1b9a", color: "white", padding: "15px", borderRadius: "10px", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Crowdfund Project</h2>
        <div>
          {account ? (
            <span style={{ background: "#fff", color: "#6a1b9a", padding: "8px 16px", borderRadius: "20px", fontWeight: "bold" }}>
              {shortenAddress(account)}
            </span>
          ) : (
            <button
              onClick={connectWallet}
              disabled={loading}
              style={{ background: "#fff", color: "#6a1b9a", border: "none", padding: "10px 20px", borderRadius: "30px", fontWeight: "bold", cursor: "pointer" }}
            >
              {loading ? "Connecting..." : "Connect Wallet"}
            </button>
          )}
        </div>
      </nav>

      {/* Main */}
      <div style={{ maxWidth: "800px", margin: "0 auto", textAlign: "center" }}>
        <div style={{ background: "white", borderRadius: "15px", padding: "30px", boxShadow: "0 10px 30px rgba(0,0,0,0.1)" }}>
          <h1 style={{ color: "#4a148c", marginBottom: "10px" }}>Support Our Cause</h1>
          <p style={{ color: "#666", fontSize: "18px" }}>Every contribution brings us closer to the goal!</p>

          {/* Balance Display */}
          <div style={{ margin: "30px 0", padding: "20px", background: "#f8f0ff", borderRadius: "10px" }}>
            <h3 style={{ margin: "10px 0", color: "#333" }}>
              Total Raised: <strong style={{ color: "#6a1b9a" }}>{balance} ETH</strong>
            </h3>

            {account && (
              <h4 style={{ margin: "10px 0", color: "#555" }}>
                Your Contribution: <strong style={{ color: "#9c27b0" }}>{yourBalance} ETH</strong>
              </h4>
            )}
          </div>

          {/* Donation */}
          {account && (
            <div style={{ margin: "30px 0" }}>
              <input
                type="number"
                step="0.001"
                placeholder="Enter amount in ETH"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{
                  padding: "15px",
                  width: "70%",
                  fontSize: "18px",
                  borderRadius: "10px",
                  border: "2px solid #ddd",
                  marginRight: "10px"
                }}
              />

              <button
                onClick={donate}
                disabled={loading || !amount}
                style={{
                  padding: "15px 30px",
                  fontSize: "18px",
                  background: loading ? "#999" : "#9c27b0",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  cursor: loading ? "not-allowed" : "pointer",
                  fontWeight: "bold"
                }}
              >
                {loading ? "Sending..." : "Donate Now"}
              </button>
            </div>
          )}

          {/* Owner Withdraw Button */}
          {account && account.toLowerCase() === "REPLACE_WITH_YOUR_OWNER_ADDRESS".toLowerCase() && (
            <button
              onClick={withdrawAll}
              style={{
                marginTop: "20px",
                padding: "12px 25px",
                background: "#d32f2f",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "bold"
              }}
            >
              Withdraw All Funds (Owner Only)
            </button>
          )}

          {/* Messages */}
          {message && <div style={{ marginTop: "20px", padding: "15px", background: "#e8f5e8", borderRadius: "8px", color: "green" }}>{message}</div>}
          {error && <div style={{ marginTop: "20px", padding: "15px", background: "#ffebee", borderRadius: "8px", color: "red" }}>{error}</div>}
        </div>

        <p style={{ marginTop: "30px", color: "#888", fontSize: "14px" }}>
          Contract: {contractAddress}
        </p>
      </div>
    </div>
  );
}

export default Crowdfund;
