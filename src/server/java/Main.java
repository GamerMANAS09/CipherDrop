/**
 * Main.java
 *
 * Web mode  (5 args): java Main encrypt <in> <out> <password> <mode>
 * Web mode  (4 args): java Main decrypt <in> <out> <password>   (mode read from file header)
 * CLI mode  (0 args): interactive Scanner
 */
public class Main {

    public static void main(String[] args) {

        // Web mode
        if (args.length == 4 || args.length == 5) {
            String operation = args[0];
            String inputPath  = args[1];
            String outputPath = args[2];
            String password   = args[3];
            String mode       = args.length == 5 ? args[4] : "standard";

            try {
                FileEncryptor fileEncryptor = new FileEncryptor(password);

                if (operation.equals("encrypt")) {
                    fileEncryptor.encryptFile(inputPath, outputPath, mode);
                    System.out.println("SUCCESS: File encrypted");
                } else if (operation.equals("decrypt")) {
                    fileEncryptor.decryptFile(inputPath, outputPath);
                    System.out.println("SUCCESS: File decrypted");
                } else {
                    System.err.println("ERROR: Invalid operation.");
                    System.exit(1);
                }

            } catch (javax.crypto.AEADBadTagException e) {
                System.err.println("ERROR: Wrong password or corrupted file.");
                System.exit(1);
            } catch (java.io.FileNotFoundException e) {
                System.err.println("ERROR: File not found - " + e.getMessage());
                System.exit(1);
            } catch (Exception e) {
                System.err.println("ERROR: " + e.getMessage());
                System.exit(1);
            }

            return;
        }

        // CLI mode
        java.util.Scanner scanner = new java.util.Scanner(System.in);

        System.out.println("╔══════════════════════════════════════╗");
        System.out.println("║     Hybrid File Encryption Tool      ║");
        System.out.println("║   AES-GCM + Custom Cipher (Java)     ║");
        System.out.println("╚══════════════════════════════════════╝");
        System.out.println();

        System.out.print("Enter operation (encrypt / decrypt): ");
        String operation = scanner.nextLine().trim().toLowerCase();

        if (!operation.equals("encrypt") && !operation.equals("decrypt")) {
            System.out.println("[X] Invalid operation.");
            return;
        }

        System.out.print("Enter input file path: ");
        String inputPath = scanner.nextLine().trim();

        System.out.print("Enter output file path: ");
        String outputPath = scanner.nextLine().trim();

        System.out.print("Enter password: ");
        String password = scanner.nextLine().trim();

        if (password.isEmpty()) {
            System.out.println("[X] Password cannot be empty.");
            return;
        }

        String mode = "standard";
        if (operation.equals("encrypt")) {
            System.out.print("Enter mode (standard / maximum) [default: standard]: ");
            String modeInput = scanner.nextLine().trim().toLowerCase();
            if (modeInput.equals("maximum")) mode = "maximum";
        }

        try {
            FileEncryptor fileEncryptor = new FileEncryptor(password);
            if (operation.equals("encrypt")) {
                fileEncryptor.encryptFile(inputPath, outputPath, mode);
            } else {
                fileEncryptor.decryptFile(inputPath, outputPath);
            }
        } catch (javax.crypto.AEADBadTagException e) {
            System.out.println("[X] Wrong password or corrupted file.");
        } catch (java.io.FileNotFoundException e) {
            System.out.println("[X] File not found: " + e.getMessage());
        } catch (Exception e) {
            System.out.println("[X] Error: " + e.getMessage());
        }

        scanner.close();
    }
}