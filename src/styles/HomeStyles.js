import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d9d9d9",
    alignItems: "center",
    paddingTop: 60,
  },

  menuIconContainer: {
    width: "90%",
    alignItems: "flex-start",
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 40,
  },

  card: {
    width: "85%",
    backgroundColor: "white",
    paddingVertical: 50,
    borderRadius: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },

  selectRole: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 25,
  },

  btn: {
    backgroundColor: "#fff",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
  },

  btnText: {
    fontSize: 16,
    fontWeight: "500",
  },
});
