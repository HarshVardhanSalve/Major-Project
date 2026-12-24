pipeline {
    agent any

    environment {
        IMAGE_NAME = "wanderlust"
        IMAGE_TAG = "latest"
    }

    stages {

        stage('Install Dependencies') {
            steps {
                bat 'npm ci'
            }
        }

        stage('Security Scan') {
            steps {
                catchError(buildResult: 'SUCCESS', stageResult: 'UNSTABLE') {
                    bat 'npm audit --audit-level=high'
                }
            }
        }

        stage('Application Check') {
            steps {
                bat 'node --version'
                bat 'npm --version'
                bat 'node --check app.js'
            }
        }

        stage('Docker Build') {
            steps {
                bat 'docker build -t %IMAGE_NAME%:%IMAGE_TAG% .'
            }
        }

        stage('Docker Push') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-creds',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASS'
                    )
                ]) {

                    bat '''
                    docker login -u %DOCKER_USER% -p %DOCKER_PASS%
                    if errorlevel 1 exit /b 1

                    docker tag %IMAGE_NAME%:%IMAGE_TAG% %DOCKER_USER%/%IMAGE_NAME%:%IMAGE_TAG%
                    if errorlevel 1 exit /b 1

                    docker push %DOCKER_USER%/%IMAGE_NAME%:%IMAGE_TAG%
                    if errorlevel 1 exit /b 1

                    docker logout
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                withCredentials([
                    string(credentialsId: 'atlasdb-url', variable: 'ATLASDB_URL'),
                    string(credentialsId: 'session-secret', variable: 'SECRET'),
                    string(credentialsId: 'cloud-name', variable: 'CLOUD_NAME'),
                    string(credentialsId: 'cloud-api-key', variable: 'CLOUD_API_KEY'),
                    string(credentialsId: 'cloud-api-secret', variable: 'CLOUD_API_SECRET'),
                    string(credentialsId: 'map-token', variable: 'MAP_TOKEN')
                ]) {
                    bat '''
                    docker compose config --quiet
                    if errorlevel 1 exit /b 1

                    docker compose pull
                    if errorlevel 1 exit /b 1

                    docker compose up -d --build --force-recreate --scale app=3
                    if errorlevel 1 exit /b 1

                    docker compose ps
                    '''
                }
            }
        }

        stage('Success') {
            steps {
                echo '========================================='
                echo ' Wanderlust Docker Image Uploaded!'
                echo ' Image : %IMAGE_NAME%:%IMAGE_TAG%'
                echo ' Docker Hub Push Successful!'
                echo ' Deployed with 3 replicas behind Nginx!'
                echo '========================================='
            }
        }
    }

    post {
        success {
            echo 'Pipeline completed successfully.'
        }

        unstable {
            echo 'Pipeline completed with security warnings (npm audit).'
        }

        failure {
            echo 'Pipeline failed. Check Jenkins Console Output.'
        }

        always {
            cleanWs()
        }
    }
}