// P0.5 spike 1, condition (a): native PencilKit baseline.
// Swift Playgrounds on the iPad: create an App, replace the generated ContentView with this
// file's contents, run. Black ink on white, Pencil only, to match conditions (b) and (c).
import PencilKit
import SwiftUI

struct PencilCanvas: UIViewRepresentable {
    func makeUIView(context: Context) -> PKCanvasView {
        let view = PKCanvasView()
        view.drawingPolicy = .pencilOnly
        view.backgroundColor = .white
        view.overrideUserInterfaceStyle = .light
        view.tool = PKInkingTool(.pen, color: .black, width: 4)
        return view
    }
    func updateUIView(_ uiView: PKCanvasView, context: Context) {}
}

struct ContentView: View {
    @State private var id = UUID()
    var body: some View {
        ZStack(alignment: .topLeading) {
            PencilCanvas().id(id).ignoresSafeArea()
            HStack {
                Text("PENCILKIT").font(.system(size: 20, weight: .semibold, design: .monospaced))
                Spacer()
                Button("CLEAR") { id = UUID() }.font(.system(size: 16, weight: .semibold))
            }
            .padding(12)
            .foregroundColor(.black)
        }
    }
}
