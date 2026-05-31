import SwiftUI

struct AppColors {
    static let background = Color(red: 0.98, green: 0.98, blue: 0.95)
    static let cardBackground = Color.white
    static let text = Color(red: 0.2, green: 0.2, blue: 0.2)

    // Vibrant Kid-Friendly Palette
    static let dailyThemes: [Color] = [
        .orange,    // Mondayish
        .blue,      // Tuesdayish
        .green,     // Wednesdayish
        .purple,    // Thursdayish
        .pink,      // Fridayish
        .red,       // Saturdayish
        .mint,      // Sundayish
        .cyan,
        .indigo,
        .teal
    ]

    @AppStorage("themeColorIndex") static var themeColorIndex: Int = 0

    static var primary: Color {
        dailyThemes[themeColorIndex % dailyThemes.count]
    }
}

extension View {
    func kidFriendlyCard() -> some View {
        self.padding()
            .background(AppColors.cardBackground)
            .clipShape(RoundedRectangle(cornerRadius: 25, style: .continuous))
            .shadow(color: Color.black.opacity(0.05), radius: 10, x: 0, y: 5)
    }
}

struct RoundedButtonStyle: ButtonStyle {
    var isCompleted: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .padding()
            .background(isCompleted ? AppColors.primary : Color.gray.opacity(0.1))
            .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
            .scaleEffect(configuration.isPressed ? 0.95 : 1.0)
            .animation(.spring(), value: configuration.isPressed)
    }
}
