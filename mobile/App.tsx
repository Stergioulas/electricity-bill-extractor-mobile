
import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  Share,
  View,
} from "react-native";

import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";

type SelectedFile = {
  name: string;
  uri: string;
  type: "pdf" | "image";
  mimeType?: string;
};

type ExtractionResponse = {
  data: {
    full_name: string | null;
    street_address: string | null;
    postal_code: string | null;
    city_or_area: string | null;
    supply_number: string | null;
    provider: string | null;
    field_notes: string[];
  };
  response_time_seconds: number;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
  model: string;
  paid_tier_equivalent_cost_usd: number;
};

const API_BASE_URL = "http://192.168.1.37:8000";

export default function App() {
  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedFile, setSelectedFile] =
    useState<SelectedFile | null>(null);
  const [loading, setLoading] = useState(false);
  
  const [extracting, setExtracting] = useState(false);
  const [extractionResult, setExtractionResult] =
    useState<ExtractionResponse | null>(null);
  const [editableData, setEditableData] = useState({
    full_name: "",
    street_address: "",
    postal_code: "",
    city_or_area: "",
    supply_number: "",
    provider: "",
  });
  const [confirmedJson, setConfirmedJson] = useState<string | null>(null);

  const selectPDF = async () => {
    try {
      setLoading(true);

      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets.length > 0) {
        const file = result.assets[0];

        setSelectedFile({
  name: file.name,
  uri: file.uri,
  type: "pdf",
  mimeType: file.mimeType || "application/pdf",
});
        setSheetVisible(false);
      }
    } catch (error) {
      Alert.alert("Σφάλμα", "Δεν ήταν δυνατή η επιλογή του PDF.");
    } finally {
      setLoading(false);
    }
  };

  const selectPhoto = async () => {
    try {
      setLoading(true);

      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Απαιτείται άδεια",
          "Χρειάζεται πρόσβαση στη συλλογή φωτογραφιών."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets.length > 0) {
        const photo = result.assets[0];

        setSelectedFile({
  name: photo.fileName || "Logariasmos.jpg",
  uri: photo.uri,
  type: "image",
  mimeType: photo.mimeType || "image/jpeg",
});

        setSheetVisible(false);
      }
    } catch (error) {
      Alert.alert("Σφάλμα", "Δεν ήταν δυνατή η επιλογή φωτογραφίας.");
    } finally {
      setLoading(false);
    }
  };

  const takePhoto = async () => {
    try {
      setLoading(true);

      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Απαιτείται άδεια",
          "Χρειάζεται πρόσβαση στην κάμερα για να φωτογραφίσεις τον λογαριασμό."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets.length > 0) {
        const photo = result.assets[0];

        setSelectedFile({
  name: photo.fileName || "Logariasmos.jpg",
  uri: photo.uri,
  type: "image",
  mimeType: photo.mimeType || "image/jpeg",
});

        setSheetVisible(false);
      }
    } catch (error) {
      Alert.alert("Σφάλμα", "Δεν ήταν δυνατή η χρήση της κάμερας.");
    } finally {
      setLoading(false);
    }
  };
const extractBill = async () => {
  if (!selectedFile) {
    Alert.alert("Προσοχή", "Επίλεξε πρώτα έναν λογαριασμό.");
    return;
  }

  try {
    setExtracting(true);
    setExtractionResult(null);

    const formData = new FormData();

    // Expo File + expo/fetch για σωστή multipart αποστολή αρχείων.
    const file = new File(selectedFile.uri);
    formData.append("file", file, selectedFile.name);

    const response = await expoFetch(
      `${API_BASE_URL}/api/v1/extract`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.detail || "Αποτυχία αναγνώρισης λογαριασμού."
      );
    }

    setExtractionResult(result);
    setEditableData({
      full_name: result.data.full_name || "",
      street_address: result.data.street_address || "",
      postal_code: result.data.postal_code || "",
      city_or_area: result.data.city_or_area || "",
      supply_number: result.data.supply_number || "",
      provider: result.data.provider || "",
    });
    setConfirmedJson(null);

    Alert.alert(
      "Επιτυχία!",
      "Ο λογαριασμός αναγνωρίστηκε επιτυχώς."
    );

  } catch (error) {
    Alert.alert(
      "Σφάλμα",
      error instanceof Error ? error.message : "Κάτι πήγε στραβά."
    );
  } finally {
    setExtracting(false);
  }
};

  const updateField = (field: keyof typeof editableData, value: string) => {
    setEditableData((current) => ({ ...current, [field]: value }));
    setConfirmedJson(null);
  };

  const confirmAndExport = async () => {
    const confirmedData = {
      ...editableData,
      field_notes: extractionResult?.data.field_notes || [],
    };
    const json = JSON.stringify(confirmedData, null, 2);
    setConfirmedJson(json);

    try {
      await Share.share({
        title: "BillFlow - Επιβεβαιωμένα στοιχεία",
        message: json,
      });
    } catch {
      Alert.alert("Σφάλμα", "Δεν ήταν δυνατή η κοινοποίηση του JSON.");
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setExtractionResult(null);
    setConfirmedJson(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F5F7FB"
      />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              BillFlow<Text style={styles.logoDot}>.</Text>
            </Text>
            <Text style={styles.subtitle}>
              SMART BILL MANAGEMENT
            </Text>
          </View>

          <Pressable
            style={styles.profile}
            onPress={() =>
              Alert.alert("BillFlow", "Οι ρυθμίσεις έρχονται σύντομα.")
            }
          >
            <Text style={styles.profileIcon}>G</Text>
          </Pressable>
        </View>

        {/* WELCOME */}
        <View style={styles.welcome}>
          <Text style={styles.greeting}>Καλώς ήρθες 👋</Text>

          <Text style={styles.heading}>
            Οι λογαριασμοί σου,{"\n"}
            <Text style={styles.headingBlue}>
              πιο απλοί από ποτέ.
            </Text>
          </Text>

          <Text style={styles.description}>
            Ανέβασε έναν λογαριασμό ρεύματος και άφησε την
            τεχνητή νοημοσύνη να αναλάβει την καταχώριση.
          </Text>
        </View>

        {/* MAIN CARD */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>✦ AI POWERED</Text>
            </View>

            <Text style={styles.heroIcon}>⚡</Text>
          </View>

          <Text style={styles.heroTitle}>
            Έτοιμος για{"\n"}νέο λογαριασμό;
          </Text>

          <Text style={styles.heroDescription}>
            PDF ή φωτογραφία. Η εξαγωγή των στοιχείων
            γίνεται αυτόματα.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => setSheetVisible(true)}
          >
            <Text style={styles.primaryButtonText}>
              +  Νέος λογαριασμός
            </Text>
            <Text style={styles.arrow}>→</Text>
          </Pressable>
        </View>

        {/* SELECTED FILE */}
        {selectedFile && (
          <View style={styles.selectedCard}>
            <View style={styles.selectedIcon}>
              <Text style={styles.selectedEmoji}>
                {selectedFile.type === "pdf" ? "📄" : "🖼️"}
              </Text>
            </View>

            <View style={styles.selectedInfo}>
              <Text style={styles.selectedLabel}>
                ΕΠΙΛΕΓΜΕΝΟ ΑΡΧΕΙΟ
              </Text>
              <Text style={styles.selectedName} numberOfLines={2}>
                {selectedFile.name}
              </Text>
              <Text style={styles.selectedStatus}>
                ✓ Επιλέχθηκε επιτυχώς
              </Text>
            </View>

            <Pressable onPress={removeFile} style={styles.removeButton}>
              <Text style={styles.removeText}>✕</Text>
            </Pressable>

            {selectedFile.type === "image" && (
              <Image
                source={{ uri: selectedFile.uri }}
                style={styles.previewImage}
              />
            )}
          </View>
        )}
{selectedFile && (
  <Pressable
    style={[
      styles.primaryButton,
      extracting && { opacity: 0.6 },
    ]}
    onPress={extractBill}
    disabled={extracting}
  >
    <Text style={styles.primaryButtonText}>
      {extracting
        ? "Γίνεται αναγνώριση..."
        : "Αναγνώριση λογαριασμού"}
    </Text>

    <Text style={styles.arrow}>→</Text>
  </Pressable>
)}

       {extractionResult && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Έλεγχος στοιχείων</Text>
            <Text style={styles.resultIntro}>
              Έλεγξε τα στοιχεία που αναγνώρισε το Gemini. Μπορείς να τα διορθώσεις πριν από την επιβεβαίωση.
            </Text>

            <Text style={styles.resultLabel}>Ονοματεπώνυμο</Text>
            <TextInput style={styles.resultInput} value={editableData.full_name}
              onChangeText={(value) => updateField("full_name", value)} placeholder="Ονοματεπώνυμο" />

            <Text style={styles.resultLabel}>Διεύθυνση</Text>
            <TextInput style={styles.resultInput} value={editableData.street_address}
              onChangeText={(value) => updateField("street_address", value)} placeholder="Οδός και αριθμός" />

            <Text style={styles.resultLabel}>Τ.Κ.</Text>
            <TextInput style={styles.resultInput} value={editableData.postal_code}
              onChangeText={(value) => updateField("postal_code", value)} placeholder="Ταχυδρομικός κώδικας"
              keyboardType="number-pad" />

            <Text style={styles.resultLabel}>Πόλη / Περιοχή</Text>
            <TextInput style={styles.resultInput} value={editableData.city_or_area}
              onChangeText={(value) => updateField("city_or_area", value)} placeholder="Πόλη / Περιοχή" />

            <Text style={styles.resultLabel}>Αριθμός παροχής</Text>
            <TextInput style={styles.resultInput} value={editableData.supply_number}
              onChangeText={(value) => updateField("supply_number", value)} placeholder="Αριθμός παροχής" />

            <Text style={styles.resultLabel}>Πάροχος</Text>
            <TextInput style={styles.resultInput} value={editableData.provider}
              onChangeText={(value) => updateField("provider", value)} placeholder="Πάροχος" />

            {extractionResult.data.field_notes.length > 0 && (
              <View style={styles.notesBox}>
                <Text style={styles.notesTitle}>Σημειώσεις αναγνώρισης</Text>
                {extractionResult.data.field_notes.map((note, index) => (
                  <Text key={index} style={styles.noteText}>• {note}</Text>
                ))}
              </View>
            )}

            <Text style={styles.resultMetrics}>
              Χρόνος: {extractionResult.response_time_seconds.toFixed(2)} sec
              {"\n"}
              Tokens: {extractionResult.usage.input_tokens} / {extractionResult.usage.output_tokens}
              {"\n"}
              Μοντέλο: {extractionResult.model}
            </Text>

            <Pressable style={styles.confirmButton} onPress={confirmAndExport}>
              <Text style={styles.confirmButtonText}>Επιβεβαίωση & εξαγωγή JSON</Text>
              <Text style={styles.confirmButtonArrow}>→</Text>
            </Pressable>

            {confirmedJson && (
              <View style={styles.jsonBox}>
                <Text style={styles.jsonTitle}>Επιβεβαιωμένο JSON</Text>
                <Text selectable style={styles.jsonText}>{confirmedJson}</Text>
              </View>
            )}
          </View>
        )}

        {/* HOW IT WORKS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Πώς λειτουργεί</Text>
          <Text style={styles.sectionCaption}>3 απλά βήματα</Text>
        </View>

        <View style={styles.featureCard}>
          <View style={styles.featureIcon}>
            <Text style={styles.featureEmoji}>📄</Text>
          </View>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>
              01. Ανέβασε τον λογαριασμό
            </Text>
            <Text style={styles.featureDescription}>
              PDF ή φωτογραφία από το κινητό σου.
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={styles.featureIcon}>
            <Text style={styles.featureEmoji}>✦</Text>
          </View>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>
              02. Αυτόματη αναγνώριση
            </Text>
            <Text style={styles.featureDescription}>
              Το AI εντοπίζει τα απαραίτητα στοιχεία.
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={styles.featureIcon}>
            <Text style={styles.featureEmoji}>✓</Text>
          </View>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>
              03. Έλεγχος και επιβεβαίωση
            </Text>
            <Text style={styles.featureDescription}>
              Ελέγχεις τα στοιχεία πριν την εξαγωγή.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          BILLFLOW  •  POWERED BY AI
        </Text>
      </ScrollView>

      {/* UPLOAD BOTTOM SHEET */}
      <Modal
        visible={sheetVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSheetVisible(false)}
      >
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setSheetVisible(false)}
          />

          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  Νέος λογαριασμός
                </Text>
                <Text style={styles.sheetSubtitle}>
                  Πώς θέλεις να προσθέσεις τον λογαριασμό σου;
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={() => setSheetVisible(false)}
              >
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.optionCard}
              onPress={selectPDF}
              disabled={loading}
            >
              <View style={[styles.optionIcon, { backgroundColor: "#EAF0FF" }]}>
                <Text style={styles.optionEmoji}>📄</Text>
              </View>

              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Επιλογή PDF</Text>
                <Text style={styles.optionDescription}>
                  Από τα αρχεία της συσκευής σου
                </Text>
              </View>

              <Text style={styles.optionArrow}>›</Text>
            </Pressable>

            <Pressable
              style={styles.optionCard}
              onPress={selectPhoto}
              disabled={loading}
            >
              <View style={[styles.optionIcon, { backgroundColor: "#E9F8F3" }]}>
                <Text style={styles.optionEmoji}>🖼️</Text>
              </View>

              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>
                  Επιλογή φωτογραφίας
                </Text>
                <Text style={styles.optionDescription}>
                  Από τη συλλογή φωτογραφιών σου
                </Text>
              </View>

              <Text style={styles.optionArrow}>›</Text>
            </Pressable>

            <Pressable
              style={styles.optionCard}
              onPress={takePhoto}
              disabled={loading}
            >
              <View style={[styles.optionIcon, { backgroundColor: "#FFF3E7" }]}>
                <Text style={styles.optionEmoji}>📷</Text>
              </View>

              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>
                  Χρήση κάμερας
                </Text>
                <Text style={styles.optionDescription}>
                  Φωτογράφισε τον λογαριασμό σου
                </Text>
              </View>

              <Text style={styles.optionArrow}>›</Text>
            </Pressable>

            {loading && (
              <Text style={styles.loadingText}>
                Παρακαλώ περίμενε...
              </Text>
            )}

            <Text style={styles.sheetFooter}>
              Υποστηρίζονται αρχεία PDF και εικόνες.
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 36,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 38,
  },
  logo: {
    fontSize: 27,
    fontWeight: "800",
    color: "#15243B",
    letterSpacing: -1,
  },
  logoDot: {
    color: "#3678F6",
  },
  subtitle: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#8290A5",
    marginTop: 3,
  },
  profile: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#E5ECF9",
    alignItems: "center",
    justifyContent: "center",
  },
  profileIcon: {
    color: "#3678F6",
    fontSize: 18,
    fontWeight: "800",
  },
  welcome: {
    marginBottom: 26,
  },
  greeting: {
    color: "#64748B",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 12,
  },
  heading: {
    color: "#15243B",
    fontSize: 31,
    fontWeight: "800",
    lineHeight: 39,
    letterSpacing: -1,
  },
  headingBlue: {
    color: "#3678F6",
  },
  description: {
    color: "#748197",
    fontSize: 14,
    lineHeight: 23,
    marginTop: 13,
  },
  heroCard: {
    backgroundColor: "#15243B",
    borderRadius: 26,
    padding: 23,
    marginBottom: 34,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  aiBadge: {
    backgroundColor: "#263B5C",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  aiBadgeText: {
    color: "#83B3FF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  heroIcon: {
    fontSize: 29,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  heroDescription: {
    color: "#B8C5D8",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 12,
    marginBottom: 23,
  },
  primaryButton: {
    backgroundColor: "#3678F6",
    borderRadius: 15,
    minHeight: 54,
    paddingHorizontal: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  arrow: {
    color: "#FFFFFF",
    fontSize: 23,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 17,
  },
  sectionTitle: {
    color: "#15243B",
    fontSize: 19,
    fontWeight: "800",
  },
  sectionCaption: {
    color: "#8995A8",
    fontSize: 12,
  },
  featureCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#14243D",
    shadowOpacity: 0.035,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  featureIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#EDF3FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  featureEmoji: {
    fontSize: 20,
    color: "#3678F6",
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    color: "#25354C",
    fontSize: 13,
    fontWeight: "700",
  },
  featureDescription: {
    color: "#8490A2",
    fontSize: 11,
    marginTop: 5,
  },
  footer: {
    textAlign: "center",
    color: "#A3ADBC",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: 25,
  },

  // Selected file
  selectedCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    marginBottom: 30,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#14243D",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  selectedIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#EDF3FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  selectedEmoji: {
    fontSize: 21,
  },
  selectedInfo: {
    flex: 1,
  },
  selectedLabel: {
    color: "#8A97A9",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  selectedName: {
    color: "#25354C",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  selectedStatus: {
    color: "#269B72",
    fontSize: 10,
    marginTop: 4,
    fontWeight: "600",
  },
  removeButton: {
    padding: 8,
  },
  removeText: {
    color: "#8A97A9",
    fontSize: 17,
  },
  previewImage: {
    width: 50,
    height: 50,
    borderRadius: 10,
    marginLeft: 8,
  },

  // Bottom sheet
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 22, 42, 0.55)",
  },
  bottomSheet: {
    backgroundColor: "#F8FAFE",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 35,
  },
  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#CBD4E1",
    alignSelf: "center",
    marginBottom: 25,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },
  sheetTitle: {
    color: "#15243B",
    fontSize: 22,
    fontWeight: "800",
  },
  sheetSubtitle: {
    color: "#8290A5",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#E9EEF6",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  closeText: {
    color: "#53647B",
    fontSize: 16,
    fontWeight: "700",
  },
  optionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EDF0F6",
  },
  optionIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  optionEmoji: {
    fontSize: 23,
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    color: "#1C2C45",
    fontSize: 14,
    fontWeight: "800",
  },
  optionDescription: {
    color: "#8995A8",
    fontSize: 11,
    marginTop: 5,
  },
  optionArrow: {
    color: "#3678F6",
    fontSize: 27,
    fontWeight: "400",
    marginLeft: 8,
  },
  loadingText: {
    textAlign: "center",
    color: "#3678F6",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 5,
  },
  sheetFooter: {
    textAlign: "center",
    color: "#9AA5B5",
    fontSize: 10,
    marginTop: 12,
  },
  resultIntro: {
    color: "#64748B",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 8,
  },
  resultInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#DCE3ED",
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: "#1E293B",
    fontSize: 15,
    marginTop: 6,
  },
  confirmButton: {
    backgroundColor: "#16845D",
    borderRadius: 14,
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1,
  },
  confirmButtonArrow: {
    color: "#FFFFFF",
    fontSize: 23,
    marginLeft: 10,
  },
  notesBox: {
    backgroundColor: "#FFF8E8",
    borderRadius: 12,
    padding: 12,
    marginTop: 18,
  },
  notesTitle: {
    color: "#8A5A10",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6,
  },
  noteText: {
    color: "#76531E",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  jsonBox: {
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  jsonTitle: {
    color: "#172554",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  jsonText: {
    color: "#334155",
    fontSize: 11,
    lineHeight: 17,
    fontFamily: "monospace",
  },
  resultCard: {
  backgroundColor: "#FFFFFF",
  borderRadius: 18,
  padding: 18,
  marginTop: 20,
  marginBottom: 20,
  borderWidth: 1,
  borderColor: "#E5E7EB",
},

resultTitle: {
  fontSize: 20,
  fontWeight: "700",
  color: "#172554",
  marginBottom: 18,
},

resultLabel: {
  fontSize: 13,
  color: "#64748B",
  marginTop: 12,
},

resultValue: {
  fontSize: 16,
  fontWeight: "600",
  color: "#1E293B",
  marginTop: 4,
},

resultMetrics: {
  fontSize: 12,
  color: "#64748B",
  marginTop: 20,
  lineHeight: 20,
},
});
