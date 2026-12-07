// components/ResultsModal.tsx
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { NO_PHONE, Place } from "../services/overpass";

type Props = {
  visible: boolean;
  onClose: () => void;
  onRetry: () => void;
  title: string;
  icon: string;
  color: string;
  isSearching: boolean;
  error: string;
  places: Place[];
};

const formatDistance = (km: number) =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;

const callPlace = (place: Place) => {
  if (place.phone === NO_PHONE) {
    Alert.alert(
      "Phone Number Unavailable",
      "This facility does not have a phone number."
    );
    return;
  }
  Linking.openURL(`tel:${place.phone}`).catch(() =>
    Alert.alert("Call Error", "Unable to open the phone dialer.")
  );
};

const openDirections = (place: Place) => {
  Linking.openURL(
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`
  ).catch(() => Alert.alert("Error", "Unable to open maps."));
};

export default function ResultsModal({
  visible,
  onClose,
  onRetry,
  title,
  icon,
  color,
  isSearching,
  error,
  places,
}: Props) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.headerIcon, { backgroundColor: color + "18" }]}>
            <Text style={{ fontSize: 26 }}>{icon}</Text>
          </View>

          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.title}>Nearby {title}</Text>
            {!isSearching && !error && (
              <Text style={styles.subtitle}>{places.length} found</Text>
            )}
          </View>

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        {/* Loading */}
        {isSearching && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={color} />
            <Text style={styles.centerText}>Searching nearby {title}...</Text>
          </View>
        )}

        {/* Error / Empty */}
        {!isSearching && error !== "" && (
          <View style={styles.center}>
            <Text style={{ fontSize: 48 }}>😕</Text>
            <Text style={styles.centerText}>{error}</Text>
            <Pressable
              style={[styles.retryBtn, { backgroundColor: color }]}
              onPress={onRetry}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        )}

        {/* Results */}
        {!isSearching && error === "" && (
          <FlatList
            data={places}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => {
              const hasPhone = item.phone !== NO_PHONE;
              return (
                <View
                  style={[
                    styles.card,
                    index === 0 && {
                      borderColor: "#167D8D",
                      borderWidth: 1.5,
                    },
                  ]}
                >
                  {index === 0 && (
                    <View style={styles.nearestTag}>
                      <Text style={styles.nearestText}>NEAREST</Text>
                    </View>
                  )}

                  <Text style={styles.name}>{item.name}</Text>

                  <View style={styles.metaRow}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        📍 {formatDistance(item.distance)} away
                      </Text>
                    </View>
                    <Text style={styles.phone}>
                      📞 {hasPhone ? item.phone : "No phone number"}
                    </Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Pressable
                      style={[
                        styles.actionBtn,
                        // পরিবর্তন: ফোন না থাকলে গাঢ় ধূসর, যাতে সাদা লেখা পড়া যায়
                        { backgroundColor: hasPhone ? "#167D8D" : "#7B8794" },
                      ]}
                      onPress={() => callPlace(item)}
                    >
                      <Text style={styles.actionText}>📞 Call</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.actionBtn,
                        { backgroundColor: "#102A43" },
                      ]}
                      onPress={() => openDirections(item)}
                    >
                      <Text style={styles.actionText}>🧭 Directions</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAF4F4",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#D9E7E7",
    backgroundColor: "#FFFFFF",
  },
  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#102A43",
  },
  // পরিবর্তন: গাঢ় রং
  subtitle: {
    fontSize: 12,
    color: "#486581",
    marginTop: 3,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#DDF1F0",
    justifyContent: "center",
    alignItems: "center",
  },
  closeText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#167D8D",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  // পরিবর্তন: গাঢ় রং
  centerText: {
    fontSize: 14,
    color: "#486581",
    textAlign: "center",
    marginTop: 14,
    lineHeight: 21,
  },
  retryBtn: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#D9E7E7",
    elevation: 3,
    shadowColor: "#102A43",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  nearestTag: {
    alignSelf: "flex-start",
    backgroundColor: "#DDF1F0",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  nearestText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#167D8D",
    letterSpacing: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#102A43",
    lineHeight: 22,
  },
  metaRow: {
    marginTop: 10,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#EFF7F6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  // পরিবর্তন: গাঢ় রং
  badgeText: {
    fontSize: 12,
    color: "#486581",
    fontWeight: "600",
  },
  phone: {
    fontSize: 13,
    color: "#167D8D",
    marginTop: 10,
    fontWeight: "600",
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
});
