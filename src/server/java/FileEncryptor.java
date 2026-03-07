import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.Base64;

public class FileEncryptor {

    private static final byte MODE_STANDARD = 0x01;
    private static final byte MODE_MAXIMUM  = 0x02;

    private final HybridCipher hybridCipher;

    public FileEncryptor(String password) throws Exception {
        this.hybridCipher = new HybridCipher(password);
    }

    public void encryptFile(String inputFilePath, String outputFilePath, String mode) throws Exception {
        byte[] fileBytes = Files.readAllBytes(Paths.get(inputFilePath));
        String base64Data = Base64.getEncoder().encodeToString(fileBytes);

        byte modeHeader = MODE_STANDARD;
        String dataToEncrypt = base64Data;

        if (mode.equals("maximum")) {
            dataToEncrypt = Base64.getEncoder().encodeToString(base64Data.getBytes(StandardCharsets.UTF_8));
            modeHeader = MODE_MAXIMUM;
        }

        String encryptedData = hybridCipher.encrypt(dataToEncrypt);
        byte[] encryptedBytes = encryptedData.getBytes(StandardCharsets.UTF_8);

        // Prepend 1 header byte to encrypted bytes — fast, no OutputStream
        byte[] output = new byte[1 + encryptedBytes.length];
        output[0] = modeHeader;
        System.arraycopy(encryptedBytes, 0, output, 1, encryptedBytes.length);

        Files.write(Paths.get(outputFilePath), output);
        System.out.println("[✓] File encrypted (" + mode + " mode): " + outputFilePath);
    }

    public void decryptFile(String encryptedFilePath, String outputFilePath) throws Exception {
        byte[] allBytes = Files.readAllBytes(Paths.get(encryptedFilePath));

        byte modeHeader = allBytes[0];

        // Skip first byte efficiently — no giant string copy
        byte[] encryptedBytes = new byte[allBytes.length - 1];
        System.arraycopy(allBytes, 1, encryptedBytes, 0, encryptedBytes.length);
        String encryptedData = new String(encryptedBytes, StandardCharsets.UTF_8);

        String decryptedData = hybridCipher.decrypt(encryptedData);

        byte[] fileBytes;
        if (modeHeader == MODE_MAXIMUM) {
            String standardB64 = new String(Base64.getDecoder().decode(decryptedData), StandardCharsets.UTF_8);
            fileBytes = Base64.getDecoder().decode(standardB64);
        } else {
            fileBytes = Base64.getDecoder().decode(decryptedData);
        }

        Files.write(Paths.get(outputFilePath), fileBytes);
        System.out.println("[✓] File decrypted: " + outputFilePath);
    }
}