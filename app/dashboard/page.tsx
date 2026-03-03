"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { logoutUser, updateUserProfile } from "../../services/authService";
import { db } from "../../lib/firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
} from "firebase/firestore";

export default function Dashboard() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const router = useRouter();

  const [height, setHeight] = useState("");
  const [fitType, setFitType] = useState("");
  const [styleTags, setStyleTags] = useState("");

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [category, setCategory] = useState("");
  const [itemTags, setItemTags] = useState("");

  const [wardrobeItems, setWardrobeItems] = useState<any[]>([]);
  const [outfitRecommendations, setOutfitRecommendations] = useState<any[]>([]);

  useEffect(() => {
    if (!loading && !user) router.push("/");

    if (profile) {
      setHeight(profile.height || "");
      setFitType(profile.fitType || "");
      setStyleTags(profile.styleTags?.join(", ") || "");
    }

    if (user) {
      fetchWardrobe();
      fetchOutfits();
    }
  }, [user, profile, loading]);

  const fetchWardrobe = async () => {
    if (!user) return;

    const q = query(
      collection(db, "wardrobe"),
      where("userId", "==", user.uid)
    );

    const snapshot = await getDocs(q);
    const items: any[] = [];

    snapshot.forEach((doc) => {
      items.push({ id: doc.id, ...doc.data() });
    });

    setWardrobeItems(items);
  };

  const fetchOutfits = async () => {
    const snapshot = await getDocs(collection(db, "outfits"));
    const outfits: any[] = [];

    snapshot.forEach((doc) => {
      outfits.push({ id: doc.id, ...doc.data() });
    });

    scoreOutfits(outfits);
  };

  const scoreOutfits = (outfits: any[]) => {
    if (!profile) return;

    const userTags = (profile.styleTags || []).map((t: string) =>
      t.toLowerCase()
    );

    const scored = outfits.map((outfit) => {
      let score = 0;

      if (outfit.fitType === profile.fitType) {
        score += 3;
      }

      outfit.tags?.forEach((tag: string) => {
        if (userTags.includes(tag.toLowerCase())) {
          score += 2;
        }
      });

      return { ...outfit, score };
    });

    scored.sort((a, b) => b.score - a.score);
    setOutfitRecommendations(scored.filter((o) => o.score > 0));
  };

  if (loading) return <p style={{ padding: "40px" }}>Loading...</p>;
  if (!profile) return null;

  const handleSaveProfile = async () => {
    if (!user) return;

    const result = await updateUserProfile(user.uid, {
      height,
      fitType,
      styleTags: styleTags.split(",").map((tag) => tag.trim()),
    });

    if (result.success) {
      await refreshProfile();
      fetchOutfits();
      alert("Profile updated!");
    }
  };

  const convertToBase64 = (file: File) => {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleUpload = async () => {
    if (!imageFile || !category || !user) {
      alert("Select image and category");
      return;
    }

    const base64Image = await convertToBase64(imageFile);

    await addDoc(collection(db, "wardrobe"), {
      userId: user.uid,
      imageBase64: base64Image,
      category,
      tags: itemTags.split(",").map((tag) => tag.trim()),
      createdAt: serverTimestamp(),
    });

    alert("Item uploaded!");
    fetchWardrobe();
  };

  return (
    <div style={{ padding: "40px" }}>
      <h2>Dashboard</h2>
      <p>Email: {profile.email}</p>

      <h3>Profile</h3>
      <input
        placeholder="Height"
        value={height}
        onChange={(e) => setHeight(e.target.value)}
      />
      <br />

      <select value={fitType} onChange={(e) => setFitType(e.target.value)}>
        <option value="">Select Fit</option>
        <option value="Slim">Slim</option>
        <option value="Regular">Regular</option>
        <option value="Oversized">Oversized</option>
      </select>
      <br />

      <input
        placeholder="Style Tags"
        value={styleTags}
        onChange={(e) => setStyleTags(e.target.value)}
      />
      <br />

      <button onClick={handleSaveProfile}>Save Profile</button>

      <hr style={{ margin: "30px 0" }} />

      <h3>Upload Wardrobe Item</h3>

      <input
        type="file"
        onChange={(e) => {
          if (e.target.files) setImageFile(e.target.files[0]);
        }}
      />
      <br />

      <select value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="">Select Category</option>
        <option value="Top">Top</option>
        <option value="Bottom">Bottom</option>
        <option value="Shoes">Shoes</option>
      </select>
      <br />

      <input
        placeholder="Tags (comma separated)"
        value={itemTags}
        onChange={(e) => setItemTags(e.target.value)}
      />
      <br />

      <button onClick={handleUpload}>Upload Item</button>

      <hr style={{ margin: "30px 0" }} />

      <h3>Your Wardrobe</h3>
      {wardrobeItems.length === 0 ? (
        <p>No items uploaded yet.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
            gap: "15px",
          }}
        >
          {wardrobeItems.map((item) => (
            <div
              key={item.id}
              style={{
                border: "1px solid #ccc",
                padding: "10px",
                borderRadius: "8px",
              }}
            >
              <img
                src={item.imageBase64}
                style={{
                  width: "100%",
                  height: "150px",
                  objectFit: "cover",
                  borderRadius: "6px",
                }}
              />
              <p>
                <strong>{item.category}</strong>
              </p>
              <p style={{ fontSize: "12px" }}>
                {item.tags?.join(", ")}
              </p>
            </div>
          ))}
        </div>
      )}

      <hr style={{ margin: "30px 0" }} />

      <h3>Recommended Outfits</h3>

      {outfitRecommendations.length === 0 ? (
        <p>No matching outfits yet.</p>
      ) : (
        <ul>
          {outfitRecommendations.map((outfit) => (
            <li key={outfit.id}>
              <strong>{outfit.name}</strong> (Score: {outfit.score})
            </li>
          ))}
        </ul>
      )}

      <br />
      <br />
      <button onClick={logoutUser}>Logout</button>
    </div>
  );
}